// Integração: banco SQLite de verdade e rotas de verdade; só a IA e o disco são simulados.
jest.mock('../services/iaService');
jest.mock('../services/ArmazenamentoService');
jest.mock('../services/UsoIAService');

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const { sequelize, Usuario, Categoria, Comprovante, ChaveDeEnvio } = require('../models');
const iaService = require('../services/iaService');
const ArmazenamentoService = require('../services/ArmazenamentoService');

const IMAGEM = Buffer.from('imagem-de-teste');
const CHAVE = '3f1c2a9e-8b7d-4e55-9a10-6d2f0c1b7a44';

describe('POST /api/comprovantes com Idempotency-Key', () => {
  const jwtOriginal = process.env.JWT_SECRET;
  let usuario;
  let outroUsuario;
  let token;
  let tokenDoOutro;

  const enviar = (tokenDoUsuario, chave) => {
    const requisicao = request(app)
      .post('/api/comprovantes')
      .set('Authorization', `Bearer ${tokenDoUsuario}`)
      .attach('imagem', IMAGEM, { filename: 'comprovante.jpg', contentType: 'image/jpeg' });
    return chave === undefined ? requisicao : requisicao.set('Idempotency-Key', chave);
  };

  const totalDeComprovantes = (usuarioId) => Comprovante.count({ where: { usuarioId } });

  beforeAll(async () => {
    process.env.JWT_SECRET = 'segredo-dos-testes-de-envio';
    await sequelize.sync({ force: true });
  });

  afterAll(async () => {
    process.env.JWT_SECRET = jwtOriginal;
    await sequelize.close();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await ChaveDeEnvio.destroy({ where: {} });
    await Comprovante.destroy({ where: {}, force: true });
    await Categoria.destroy({ where: {}, force: true });
    await Usuario.destroy({ where: {}, force: true });

    usuario = await Usuario.create({ nome: 'Joao Silva', email: 'joao@exemplo.com', senha: 'SenhaSegura123!' });
    outroUsuario = await Usuario.create({ nome: 'Maria Souza', email: 'maria@exemplo.com', senha: 'SenhaSegura123!' });
    await Categoria.create({ nome: 'Outros', usuarioId: usuario.id });
    await Categoria.create({ nome: 'Outros', usuarioId: outroUsuario.id });
    token = jwt.sign({ id: usuario.id }, process.env.JWT_SECRET);
    tokenDoOutro = jwt.sign({ id: outroUsuario.id }, process.env.JWT_SECRET);

    let contador = 0;
    iaService.analisarComprovante.mockImplementation(async () => ({
      estabelecimento: `Loja ${(contador += 1)}`,
      data: '2026-11-15',
      valor: 10,
      categoriaId: null,
    }));
    ArmazenamentoService.salvar.mockImplementation(async () => `uploads/${Date.now()}-${Math.random()}.jpg`);
    ArmazenamentoService.remover.mockResolvedValue();
  });

  test('o mesmo envio repetido NÃO cria um segundo comprovante: 201 e depois 200 com o mesmo id', async () => {
    const primeira = await enviar(token, CHAVE);
    const repetida = await enviar(token, CHAVE);

    expect(primeira.status).toBe(201);
    expect(repetida.status).toBe(200);
    expect(repetida.body.data.id).toBe(primeira.body.data.id);
    expect(repetida.body.data.estabelecimento).toBe('Loja 1');
    expect(await totalDeComprovantes(usuario.id)).toBe(1);
    expect(iaService.analisarComprovante).toHaveBeenCalledTimes(1);
  });

  test('sem a chave, cada envio cria um comprovante (comportamento de antes)', async () => {
    const um = await enviar(token);
    const dois = await enviar(token);

    expect(um.status).toBe(201);
    expect(dois.status).toBe(201);
    expect(await totalDeComprovantes(usuario.id)).toBe(2);
  });

  test('chaves diferentes criam comprovantes diferentes', async () => {
    await enviar(token, CHAVE);
    const outra = await enviar(token, '8a2b7c10-1d3e-4f56-8a90-0b1c2d3e4f50');

    expect(outra.status).toBe(201);
    expect(await totalDeComprovantes(usuario.id)).toBe(2);
  });

  test('a mesma chave de OUTRO usuário não devolve o comprovante do primeiro', async () => {
    const doJoao = await enviar(token, CHAVE);
    const daMaria = await enviar(tokenDoOutro, CHAVE);

    expect(daMaria.status).toBe(201);
    expect(daMaria.body.data.id).not.toBe(doJoao.body.data.id);
    expect(daMaria.body.data.usuarioId).toBe(outroUsuario.id);
    expect(await totalDeComprovantes(usuario.id)).toBe(1);
    expect(await totalDeComprovantes(outroUsuario.id)).toBe(1);
  });

  test('dois envios ao mesmo tempo com a mesma chave: um cria, o outro recebe 409 e depois 200', async () => {
    let terminarLeitura;
    iaService.analisarComprovante.mockImplementationOnce(() => new Promise((resolver) => {
      terminarLeitura = () => resolver({ estabelecimento: 'Lenta', data: '2026-11-15', valor: 10, categoriaId: null });
    }));

    const primeira = enviar(token, CHAVE).then((resposta) => resposta);

    try {
      // espera a primeira chegar na leitura da IA (a chave já está reservada), com limite de
      // tempo para o teste nunca ficar preso
      const limite = Date.now() + 5000;
      while (!terminarLeitura && Date.now() < limite) await new Promise((resolver) => setTimeout(resolver, 5));
      expect(terminarLeitura).toBeDefined();

      const durante = await enviar(token, CHAVE);
      expect(durante.status).toBe(409);
      expect(durante.body.erro).toBe('Este envio ainda está sendo processado. Aguarde um instante e tente de novo.');
    } finally {
      // mesmo que uma asserção acima falhe, a leitura termina: senão a primeira requisição
      // ficaria pendente e o Jest não encerraria
      if (terminarLeitura) terminarLeitura();
    }

    const concluida = await primeira;
    expect(concluida.status).toBe(201);

    const depois = await enviar(token, CHAVE);
    expect(depois.status).toBe(200);
    expect(depois.body.data.id).toBe(concluida.body.data.id);
    expect(await totalDeComprovantes(usuario.id)).toBe(1);
    expect(iaService.analisarComprovante).toHaveBeenCalledTimes(1);
  });

  test('leitura falhou (422): a chave fica livre e a nova tentativa, com a mesma chave, cria o comprovante', async () => {
    const ilegivel = Object.assign(new Error('Não conseguimos ler o comprovante.'), { statusCode: 422 });
    iaService.analisarComprovante.mockRejectedValueOnce(ilegivel);

    const falha = await enviar(token, CHAVE);
    expect(falha.status).toBe(422);
    expect(await ChaveDeEnvio.count({ where: { usuarioId: usuario.id } })).toBe(0);

    const nova = await enviar(token, CHAVE);
    expect(nova.status).toBe(201);
    expect(await totalDeComprovantes(usuario.id)).toBe(1);
  });

  test('IA fora do ar (503): também libera a chave', async () => {
    iaService.analisarComprovante.mockRejectedValueOnce(Object.assign(new Error('Indisponível'), { statusCode: 503 }));

    const falha = await enviar(token, CHAVE);
    const nova = await enviar(token, CHAVE);

    expect(falha.status).toBe(503);
    expect(nova.status).toBe(201);
  });

  test('o comprovante foi excluído: repetir a chave cria outro (não devolve um que não existe mais)', async () => {
    const primeira = await enviar(token, CHAVE);
    await Comprovante.destroy({ where: { id: primeira.body.data.id }, force: true });

    const depois = await enviar(token, CHAVE);

    expect(depois.status).toBe(201);
    expect(depois.body.data.id).not.toBe(primeira.body.data.id);
    expect(await totalDeComprovantes(usuario.id)).toBe(1);
  });

  test('envio abandonado (em andamento há mais de 2 minutos) não trava a chave para sempre', async () => {
    await ChaveDeEnvio.create({ usuarioId: usuario.id, chave: CHAVE, comprovanteId: null });
    await ChaveDeEnvio.update({ createdAt: new Date(Date.now() - 3 * 60 * 1000) }, { where: { chave: CHAVE }, silent: true });

    const resposta = await enviar(token, CHAVE);

    expect(resposta.status).toBe(201);
  });

  test.each([
    ['curta demais', 'abc'],
    ['com espaço', 'chave com espaco'],
    ['com caractere perigoso', "x'; DROP TABLE comprovante;--"],
    ['longa demais', 'a'.repeat(65)],
    ['vazia', ' '],
  ])('chave inválida (%s): 400 e nada é criado', async (_nome, chave) => {
    const resposta = await enviar(token, chave);

    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('Chave de envio inválida.');
    expect(await totalDeComprovantes(usuario.id)).toBe(0);
    expect(iaService.analisarComprovante).not.toHaveBeenCalled();
  });

  test('imagem inválida continua dando o erro de sempre, mesmo com chave', async () => {
    const resposta = await request(app)
      .post('/api/comprovantes')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', CHAVE)
      .attach('imagem', Buffer.from('texto'), { filename: 'a.txt', contentType: 'text/plain' });

    expect(resposta.status).toBe(415);
    expect(await ChaveDeEnvio.count()).toBe(0);
  });

  test('sem login, 401 e nada é reservado', async () => {
    const resposta = await request(app)
      .post('/api/comprovantes')
      .set('Idempotency-Key', CHAVE)
      .attach('imagem', IMAGEM, { filename: 'comprovante.jpg', contentType: 'image/jpeg' });

    expect(resposta.status).toBe(401);
    expect(await ChaveDeEnvio.count()).toBe(0);
  });

  test('excluir o usuário apaga as chaves dele', async () => {
    await enviar(token, CHAVE);
    expect(await ChaveDeEnvio.count({ where: { usuarioId: usuario.id } })).toBe(1);

    await Comprovante.destroy({ where: {}, force: true });
    await Usuario.destroy({ where: { id: usuario.id }, force: true });

    expect(await ChaveDeEnvio.count({ where: { usuarioId: usuario.id } })).toBe(0);
  });
});
