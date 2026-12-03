import api from '../api';
import { comprovanteService } from '../comprovanteService';

jest.mock('../api', () => ({ __esModule: true, default: { post: jest.fn(), get: jest.fn() } }));

const imagem = { uri: 'file:///foto.jpg' };

describe('comprovanteService.criar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.post.mockResolvedValue({ data: {} });
  });

  test('com a chave de envio, manda o cabeçalho Idempotency-Key', async () => {
    await comprovanteService.criar(imagem, '3f1c2a9e-8b7d-4e55-9a10-6d2f0c1b7a44');

    const [url, , config] = api.post.mock.calls[0];
    expect(url).toBe('/comprovantes');
    expect(config.headers['Idempotency-Key']).toBe('3f1c2a9e-8b7d-4e55-9a10-6d2f0c1b7a44');
    expect(config.headers['Content-Type']).toBe('multipart/form-data');
    expect(config.enviarComprovante).toBe(true);
  });

  test('sem a chave, não manda o cabeçalho (compatível com quem chama sem ela)', async () => {
    await comprovanteService.criar(imagem);

    expect(api.post.mock.calls[0][2].headers).not.toHaveProperty('Idempotency-Key');
  });

  test('envia a imagem no campo "imagem", com nome e tipo padrão', async () => {
    const anexar = jest.spyOn(FormData.prototype, 'append').mockImplementation(() => {});

    await comprovanteService.criar(imagem, 'chave-de-teste-1');

    expect(anexar).toHaveBeenCalledWith('imagem', { uri: 'file:///foto.jpg', name: 'comprovante.jpg', type: 'image/jpeg' });
    anexar.mockRestore();
  });
});
