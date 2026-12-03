jest.mock('../../repositories/ChaveDeEnvioRepository');
jest.mock('../../repositories/ComprovanteRepository');
jest.mock('../../repositories/CategoriaRepository');
jest.mock('../iaService');
jest.mock('../ArmazenamentoService');
jest.mock('../UsoIAService');

const ChaveDeEnvioRepository = require('../../repositories/ChaveDeEnvioRepository');
const ComprovanteRepository = require('../../repositories/ComprovanteRepository');
const CategoriaRepository = require('../../repositories/CategoriaRepository');
const iaService = require('../iaService');
const ArmazenamentoService = require('../ArmazenamentoService');
const ComprovanteService = require('../ComprovanteService');

const arquivo = { buffer: Buffer.from('imagem-fake'), mimetype: 'image/jpeg' };
const CHAVE = 'chave-de-teste-0001';
const criadoAgora = () => new Date();
const criadoHa = (segundos) => new Date(Date.now() - segundos * 1000);

function prepararCriacaoComSucesso(id = 'comprovante-novo') {
  CategoriaRepository.findAllByUsuario.mockResolvedValue([{ id: 'cat-outros', nome: 'Outros' }]);
  iaService.analisarComprovante.mockResolvedValue({ estabelecimento: 'Mercado', data: '2026-09-14', valor: 10, categoriaId: 'cat-outros' });
  ArmazenamentoService.salvar.mockResolvedValue('uploads/a.jpg');
  ComprovanteRepository.create.mockResolvedValue({ id, estabelecimento: 'Mercado', usuarioId: 'u1', categoriaId: 'cat-outros', imagemUrl: 'uploads/a.jpg' });
}

describe('ComprovanteService.criarComIAUmaVez', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    ChaveDeEnvioRepository.liberar.mockResolvedValue(1);
    ChaveDeEnvioRepository.vincularComprovante.mockResolvedValue([1]);
  });

  test('sem chave, funciona como antes: cria e não toca na tabela de chaves', async () => {
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, undefined);

    expect(resultado.reaproveitado).toBe(false);
    expect(resultado.comprovante.id).toBe('comprovante-novo');
    expect(ChaveDeEnvioRepository.reservar).not.toHaveBeenCalled();
  });

  test('chave nova: reserva, cria o comprovante e liga a chave a ele', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue({ id: 'reserva-1' });
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.reaproveitado).toBe(false);
    expect(ChaveDeEnvioRepository.reservar).toHaveBeenCalledWith('u1', CHAVE);
    expect(ChaveDeEnvioRepository.vincularComprovante).toHaveBeenCalledWith('reserva-1', 'comprovante-novo');
    expect(ChaveDeEnvioRepository.liberar).not.toHaveBeenCalled();
  });

  test('o mesmo envio repetido devolve o comprovante já criado, sem chamar a IA nem criar outro', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue(null);
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: 'comprovante-1', createdAt: criadoHa(30) });
    ComprovanteRepository.findById.mockResolvedValue({ id: 'comprovante-1', usuarioId: 'u1', estabelecimento: 'Mercado' });

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.reaproveitado).toBe(true);
    expect(resultado.comprovante.id).toBe('comprovante-1');
    expect(iaService.analisarComprovante).not.toHaveBeenCalled();
    expect(ComprovanteRepository.create).not.toHaveBeenCalled();
  });

  test('envio anterior ainda em andamento (recente): 409, sem chamar a IA', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue(null);
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: null, createdAt: criadoAgora() });

    await expect(ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE)).rejects.toMatchObject({
      statusCode: 409,
      message: 'Este envio ainda está sendo processado. Aguarde um instante e tente de novo.',
    });
    expect(iaService.analisarComprovante).not.toHaveBeenCalled();
    expect(ChaveDeEnvioRepository.liberar).not.toHaveBeenCalled();
  });

  test('envio abandonado (em andamento há mais de 2 minutos): assume a chave e cria', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'reserva-2' });
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: null, createdAt: criadoHa(121) });
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.reaproveitado).toBe(false);
    expect(ChaveDeEnvioRepository.liberar).toHaveBeenCalledWith('reserva-1');
    expect(ChaveDeEnvioRepository.vincularComprovante).toHaveBeenCalledWith('reserva-2', 'comprovante-novo');
  });

  test('com 119 segundos ainda conta como em andamento', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue(null);
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: null, createdAt: criadoHa(119) });

    await expect(ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE)).rejects.toMatchObject({ statusCode: 409 });
  });

  test('o comprovante da chave foi excluído depois: a chave vale de novo e cria outro', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'reserva-2' });
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: 'comprovante-apagado', createdAt: criadoHa(600) });
    ComprovanteRepository.findById.mockResolvedValue(null);
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.reaproveitado).toBe(false);
    expect(ChaveDeEnvioRepository.liberar).toHaveBeenCalledWith('reserva-1');
  });

  test('a chave aponta para comprovante de OUTRO usuário: nunca devolve, cria o do usuário', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'reserva-2' });
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: 'comprovante-de-outro', createdAt: criadoHa(10) });
    ComprovanteRepository.findById.mockResolvedValue({ id: 'comprovante-de-outro', usuarioId: 'outro-usuario' });
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.reaproveitado).toBe(false);
    expect(resultado.comprovante.id).toBe('comprovante-novo');
  });

  test('a chave foi liberada entre as duas consultas: tenta reservar de novo e segue', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'reserva-2' });
    ChaveDeEnvioRepository.buscar.mockResolvedValue(null);
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.reaproveitado).toBe(false);
    expect(ChaveDeEnvioRepository.liberar).not.toHaveBeenCalled();
  });

  test('perdeu a corrida pela chave ao assumir uma chave sem uso: 409', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue(null);
    ChaveDeEnvioRepository.buscar.mockResolvedValue({ id: 'reserva-1', comprovanteId: null, createdAt: criadoHa(500) });

    await expect(ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE)).rejects.toMatchObject({ statusCode: 409 });
    expect(iaService.analisarComprovante).not.toHaveBeenCalled();
  });

  test.each([
    ['imagem ilegível (422)', Object.assign(new Error('ilegível'), { statusCode: 422 })],
    ['IA fora do ar (503)', Object.assign(new Error('fora do ar'), { statusCode: 503 })],
    ['erro inesperado', new Error('boom')],
  ])('%s: a chave é liberada para o app poder tentar de novo, e o erro segue', async (_nome, erro) => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue({ id: 'reserva-1' });
    CategoriaRepository.findAllByUsuario.mockResolvedValue([]);
    iaService.analisarComprovante.mockRejectedValue(erro);

    await expect(ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE)).rejects.toBe(erro);

    expect(ChaveDeEnvioRepository.liberar).toHaveBeenCalledWith('reserva-1');
    expect(ChaveDeEnvioRepository.vincularComprovante).not.toHaveBeenCalled();
  });

  test('se liberar a chave falhar, o erro original continua sendo o devolvido', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue({ id: 'reserva-1' });
    CategoriaRepository.findAllByUsuario.mockResolvedValue([]);
    const erro = Object.assign(new Error('ilegível'), { statusCode: 422 });
    iaService.analisarComprovante.mockRejectedValue(erro);
    ChaveDeEnvioRepository.liberar.mockRejectedValue(new Error('banco caiu'));

    await expect(ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE)).rejects.toBe(erro);
    expect(console.error).toHaveBeenCalled();
  });

  test('se ligar a chave ao comprovante falhar, o comprovante criado ainda é devolvido (só vai para o log)', async () => {
    ChaveDeEnvioRepository.reservar.mockResolvedValue({ id: 'reserva-1' });
    ChaveDeEnvioRepository.vincularComprovante.mockRejectedValue(new Error('banco caiu'));
    prepararCriacaoComSucesso();

    const resultado = await ComprovanteService.criarComIAUmaVez('u1', arquivo, CHAVE);

    expect(resultado.comprovante.id).toBe('comprovante-novo');
    expect(console.error).toHaveBeenCalled();
  });
});
