import {
  comprovanteValido,
  extrairCategorias,
  extrairComprovante,
  MENSAGEM_FORMATO_INVALIDO,
  RespostaFormatoInvalidoError,
} from '../comprovanteApi';

const comprovante = {
  id: 'abc-1',
  estabelecimento: 'Padaria',
  data: '2026-11-14',
  valor: 8.5,
  categoriaId: 'cat-1',
  observacoes: null,
};

describe('comprovanteValido', () => {
  test('comprovante completo', () => {
    expect(comprovanteValido(comprovante)).toBe(true);
  });

  test('campos que a IA não leu como null', () => {
    expect(comprovanteValido({ ...comprovante, estabelecimento: null, data: null, valor: null })).toBe(true);
  });

  test('valor como texto numérico (decimal do Postgres)', () => {
    expect(comprovanteValido({ ...comprovante, valor: '8.50' })).toBe(true);
  });

  test.each([
    ['sem id', { ...comprovante, id: undefined }],
    ['id vazio', { ...comprovante, id: '  ' }],
    ['sem categoria', { ...comprovante, categoriaId: undefined }],
    ['categoria null', { ...comprovante, categoriaId: null }],
    ['estabelecimento que não é texto', { ...comprovante, estabelecimento: 5 }],
    ['valor que não é número', { ...comprovante, valor: 'abc' }],
    ['observações que não é texto', { ...comprovante, observacoes: {} }],
    ['lista', [comprovante]],
    ['null', null],
    ['texto', 'comprovante'],
  ])('recusa: %s', (_descricao, dados) => {
    expect(comprovanteValido(dados)).toBe(false);
  });
});

describe('extrairComprovante', () => {
  test('lê o comprovante de { data: { data } }', () => {
    expect(extrairComprovante({ data: { status: 'sucesso', data: comprovante } })).toEqual(comprovante);
  });

  test.each([[undefined], [{}], [{ data: {} }], [{ data: { data: { id: 'x' } } }], [{ data: { data: null } }]])(
    'resposta fora do formato (%j) lança o erro de formato inválido',
    (resposta) => {
      expect(() => extrairComprovante(resposta)).toThrow(RespostaFormatoInvalidoError);
      expect(() => extrairComprovante(resposta)).toThrow(MENSAGEM_FORMATO_INVALIDO);
    }
  );
});

describe('extrairCategorias', () => {
  test('lê a lista de categorias', () => {
    const lista = [{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Outros' }];
    expect(extrairCategorias({ data: lista })).toEqual(lista);
  });

  test('lista vazia é válida (o usuário pode não ter categorias)', () => {
    expect(extrairCategorias({ data: [] })).toEqual([]);
  });

  test.each([
    [undefined],
    [{}],
    [{ data: null }],
    [{ data: { data: [] } }],
    [{ data: [{ id: 'c1' }] }],
    [{ data: [{ nome: 'Sem id' }] }],
    [{ data: [{ id: '', nome: 'Vazio' }] }],
    [{ data: [null] }],
  ])('resposta fora do formato (%j) lança o erro', (resposta) => {
    expect(() => extrairCategorias(resposta)).toThrow(RespostaFormatoInvalidoError);
  });
});
