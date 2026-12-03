import {
  MENSAGEM_ENVIO_EM_ANDAMENTO,
  classificarErroDeEnvio,
  gerarChaveDeEnvio,
  idDoComprovanteCriado,
} from '../envioComprovante';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('gerarChaveDeEnvio', () => {
  const sistemaOriginal = globalThis.crypto;

  afterEach(() => {
    Object.defineProperty(globalThis, 'crypto', { value: sistemaOriginal, configurable: true, writable: true });
  });

  test('usa o gerador do sistema quando existe', () => {
    Object.defineProperty(globalThis, 'crypto', { value: { randomUUID: () => 'uuid-do-sistema-1234' }, configurable: true, writable: true });

    expect(gerarChaveDeEnvio()).toBe('uuid-do-sistema-1234');
  });

  test('sem o gerador do sistema, monta um UUID v4 válido', () => {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });

    for (let i = 0; i < 50; i += 1) expect(gerarChaveDeEnvio()).toMatch(UUID_V4);
  });

  test('a chave tem o formato que a API aceita (8 a 64 letras, números, "_" e "-")', () => {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });

    expect(gerarChaveDeEnvio()).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });

  test('chaves seguidas são diferentes', () => {
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
    const chaves = new Set(Array.from({ length: 200 }, () => gerarChaveDeEnvio()));

    expect(chaves.size).toBe(200);
  });
});

describe('classificarErroDeEnvio', () => {
  test('422: imagem ilegível, com a mensagem de leitura', () => {
    expect(classificarErroDeEnvio({ response: { status: 422 } })).toEqual({
      tipo: 'ilegivel',
      mensagem: 'Não conseguimos ler o comprovante. Tente uma foto mais nítida.',
    });
  });

  test('409: envio ainda em andamento, com mensagem própria (e não a de "categoria duplicada")', () => {
    const resultado = classificarErroDeEnvio({ response: { status: 409, data: { erro: 'Este envio ainda está sendo processado.' } } });

    expect(resultado).toEqual({ tipo: 'falha', mensagem: MENSAGEM_ENVIO_EM_ANDAMENTO });
    expect(resultado.mensagem).not.toMatch(/categoria/i);
  });

  test.each([
    [503, 'Leitura indisponível no momento. Tente novamente em instantes.'],
    [500, 'Serviço indisponível no momento. Tente novamente em instantes.'],
  ])('%p: falha com a mensagem da tabela de regras', (status, mensagem) => {
    expect(classificarErroDeEnvio({ response: { status, data: {} } })).toEqual({ tipo: 'falha', mensagem });
  });

  test('sem resposta do servidor: sem conexão', () => {
    expect(classificarErroDeEnvio({ request: {} })).toEqual({ tipo: 'falha', mensagem: 'Sem conexão com o servidor.' });
  });
});

describe('idDoComprovanteCriado', () => {
  test('aceita 201 e 200 (envio repetido devolve o comprovante já criado)', () => {
    expect(idDoComprovanteCriado({ status: 201, data: { data: { id: 'abc' } } })).toBe('abc');
    expect(idDoComprovanteCriado({ status: 200, data: { data: { id: 'abc' } } })).toBe('abc');
  });

  test.each([[undefined], [{}], [{ data: { data: {} } }], [{ data: { data: { id: '' } } }], [{ data: { data: { id: 5 } } }]])(
    'resposta sem id utilizável (%j) devolve null',
    (resposta) => {
      expect(idDoComprovanteCriado(resposta)).toBeNull();
    }
  );
});
