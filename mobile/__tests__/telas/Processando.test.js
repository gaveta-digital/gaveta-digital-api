import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, BackHandler } from 'react-native';
import { router } from 'expo-router';
import Processando, { ESPERA_ATE_AVISAR_MS } from '../../app/processando';
import { comprovanteService } from '../../src/services/comprovanteService';

let mockParametros = { uri: 'file:///preparada.jpg' };
const mockDefinirOpcoes = jest.fn();

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: () => mockParametros,
  useNavigation: () => ({ setOptions: mockDefinirOpcoes }),
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('../../src/services/comprovanteService', () => ({
  comprovanteService: { criar: jest.fn() },
}));

const criado = (id) => ({ data: { status: 'sucesso', data: { id } } });
const erroHttp = (status, data = {}) => ({ response: { status, data } });

describe('Tela Processando', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // clearAllMocks só limpa as chamadas: estes dois têm implementações definidas nos testes.
    router.replace.mockReset();
    comprovanteService.criar.mockReset();
    mockParametros = { uri: 'file:///preparada.jpg' };
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('envio', () => {
    test('envia a foto uma única vez e, com o comprovante criado, abre a Revisão', async () => {
      comprovanteService.criar.mockResolvedValue(criado('abc-123'));
      await render(<Processando />);

      await act(async () => {});

      expect(comprovanteService.criar).toHaveBeenCalledTimes(1);
      expect(comprovanteService.criar).toHaveBeenCalledWith({ uri: 'file:///preparada.jpg', fileName: 'comprovante.jpg', mimeType: 'image/jpeg' }, expect.any(String));
      expect(router.replace).toHaveBeenCalledWith('/revisao/abc-123');
    });

    test('sem foto não há o que enviar: volta para a câmera', async () => {
      mockParametros = {};
      await render(<Processando />);

      expect(comprovanteService.criar).not.toHaveBeenCalled();
      expect(router.replace).toHaveBeenCalledWith('/captura');
    });

    test('enquanto envia, mostra o anel e "IA Processando" e bloqueia o gesto de voltar', async () => {
      comprovanteService.criar.mockReturnValue(new Promise(() => {}));
      await render(<Processando />);

      expect(screen.getByRole('progressbar', { name: 'Processando o comprovante' })).toBeTruthy();
      expect(screen.getByRole('header', { name: 'IA Processando…' })).toBeTruthy();
      expect(mockDefinirOpcoes).toHaveBeenLastCalledWith({ gestureEnabled: false });
    });

    test('o botão voltar do Android é ignorado durante o envio', async () => {
      let aoVoltar;
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_evento, funcao) => {
        aoVoltar = funcao;
        return { remove: jest.fn() };
      });
      comprovanteService.criar.mockReturnValue(new Promise(() => {}));
      await render(<Processando />);

      expect(aoVoltar()).toBe(true);
      expect(router.replace).not.toHaveBeenCalled();
    });
  });

  describe('imagem ilegível (422)', () => {
    test('volta para a câmera com a mensagem e o sinal para mostrar a dica de foto', async () => {
      comprovanteService.criar.mockRejectedValue(erroHttp(422));
      await render(<Processando />);

      await act(async () => {});

      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/captura',
        params: { erro: 'Não conseguimos ler o comprovante. Tente uma foto mais nítida.', ilegivel: '1' },
      });
    });
  });

  describe('falha no envio', () => {
    test.each([
      ['servidor indisponível (503)', erroHttp(503), 'Leitura indisponível no momento. Tente novamente em instantes.'],
      ['sem conexão', { request: {}, message: 'Network Error' }, null],
    ])('%s: mostra o erro com os dois botões do app', async (_nome, erro, mensagem) => {
      comprovanteService.criar.mockRejectedValue(erro);
      await render(<Processando />);

      await screen.findByRole('header', { name: 'Não foi possível enviar' });

      if (mensagem) expect(screen.getByText(mensagem)).toBeTruthy();
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Tentar de novo' }).props.accessibilityHint).toBe('Envia a mesma foto de novo');
      expect(screen.getByRole('button', { name: 'Voltar para a câmera' }).props.accessibilityHint).toBe('Volta para a câmera para tirar outra foto');
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('o bloco do erro fica centralizado (alignSelf "center"); com "stretch" e largura máxima ele colava na esquerda', async () => {
      comprovanteService.criar.mockRejectedValue(erroHttp(503));
      await render(<Processando />);

      const bloco = await screen.findByTestId('conteudo-do-erro');

      expect(bloco).toHaveStyle({ alignSelf: 'center', width: '100%', maxWidth: 354, alignItems: 'center' });
    });

    test('resposta sem o id do comprovante é tratada como erro de formato', async () => {
      comprovanteService.criar.mockResolvedValue({ data: { status: 'sucesso', data: {} } });
      await render(<Processando />);

      await screen.findByText('Recebemos uma resposta inválida do servidor.');
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('"Tentar de novo" reenvia a mesma foto e, dando certo, abre a Revisão', async () => {
      comprovanteService.criar.mockRejectedValueOnce(erroHttp(503));
      await render(<Processando />);
      await screen.findByRole('button', { name: 'Tentar de novo' });

      comprovanteService.criar.mockResolvedValue(criado('novo-1'));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));

      await act(async () => {});
      expect(comprovanteService.criar).toHaveBeenCalledTimes(2);
      expect(comprovanteService.criar).toHaveBeenLastCalledWith(expect.objectContaining({ uri: 'file:///preparada.jpg' }), expect.any(String));
      expect(router.replace).toHaveBeenCalledWith('/revisao/novo-1');
    });

    test('dois toques rápidos em "Tentar de novo" enviam uma única vez', async () => {
      comprovanteService.criar.mockRejectedValueOnce(erroHttp(503));
      await render(<Processando />);
      await screen.findByRole('button', { name: 'Tentar de novo' });

      comprovanteService.criar.mockReturnValue(new Promise(() => {}));
      const botao = screen.getByRole('button', { name: 'Tentar de novo' });
      await fireEvent.press(botao);
      await fireEvent.press(botao);

      expect(comprovanteService.criar).toHaveBeenCalledTimes(2);
    });

    test('"Voltar para a câmera" leva à Captura', async () => {
      comprovanteService.criar.mockRejectedValue(erroHttp(503));
      await render(<Processando />);

      await fireEvent.press(await screen.findByRole('button', { name: 'Voltar para a câmera' }));

      expect(router.replace).toHaveBeenCalledWith('/captura');
    });

    test('com erro, o voltar do Android leva à câmera e o gesto de voltar é liberado', async () => {
      let aoVoltar;
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_evento, funcao) => {
        aoVoltar = funcao;
        return { remove: jest.fn() };
      });
      comprovanteService.criar.mockRejectedValue(erroHttp(503));
      await render(<Processando />);
      await screen.findByRole('header', { name: 'Não foi possível enviar' });

      expect(aoVoltar()).toBe(true);
      expect(router.replace).toHaveBeenCalledWith('/captura');
      expect(mockDefinirOpcoes).toHaveBeenLastCalledWith({ gestureEnabled: true });
    });
  });

  describe('envio repetido sem duplicar (chave de envio)', () => {
    test('manda uma chave de envio junto com a foto', async () => {
      comprovanteService.criar.mockResolvedValue(criado('abc-123'));
      await render(<Processando />);
      await act(async () => {});

      const chave = comprovanteService.criar.mock.calls[0][1];
      expect(chave).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
    });

    test('"Tentar de novo" repete a MESMA chave, para a API não criar um comprovante duplicado', async () => {
      comprovanteService.criar.mockRejectedValueOnce({ request: {}, message: 'Network Error' });
      await render(<Processando />);
      await screen.findByRole('button', { name: 'Tentar de novo' });

      comprovanteService.criar.mockRejectedValueOnce(erroHttp(503));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
      await screen.findByRole('button', { name: 'Tentar de novo' });
      comprovanteService.criar.mockResolvedValueOnce(criado('abc-123'));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
      await act(async () => {});

      const chaves = comprovanteService.criar.mock.calls.map((chamada) => chamada[1]);
      expect(chaves).toHaveLength(3);
      expect(new Set(chaves).size).toBe(1);
    });

    test('abrir a tela com outra foto usa outra chave', async () => {
      comprovanteService.criar.mockResolvedValue(criado('abc-123'));
      const primeira = await render(<Processando />);
      await act(async () => {});
      await primeira.unmount();

      mockParametros = { uri: 'file:///outra-foto.jpg' };
      await render(<Processando />);
      await act(async () => {});

      const [chaveDaPrimeira, chaveDaSegunda] = comprovanteService.criar.mock.calls.map((chamada) => chamada[1]);
      expect(chaveDaSegunda).toBeTruthy();
      expect(chaveDaSegunda).not.toBe(chaveDaPrimeira);
    });

    test('409 (a tentativa anterior ainda está sendo lida): avisa com a mensagem certa, não a de categoria duplicada', async () => {
      comprovanteService.criar.mockRejectedValue(erroHttp(409, { erro: 'Este envio ainda está sendo processado.' }));
      await render(<Processando />);

      await screen.findByText('O envio anterior ainda está sendo processado. Aguarde um instante e tente de novo.');
      expect(screen.queryByText(/categoria/i)).toBeNull();
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
    });

    test('a API devolvendo 200 (envio repetido que já tinha dado certo) também abre a Revisão', async () => {
      comprovanteService.criar.mockResolvedValue({ status: 200, data: { status: 'sucesso', data: { id: 'ja-criado-1' } } });
      await render(<Processando />);
      await act(async () => {});

      expect(router.replace).toHaveBeenCalledWith('/revisao/ja-criado-1');
    });
  });

  describe('aviso de demora', () => {
    const AVISO = 'Está demorando mais que o normal. Mantenha o app aberto.';

    test('só aparece depois de 15 segundos sem resposta, e é anunciado em voz alta', async () => {
      jest.useFakeTimers();
      comprovanteService.criar.mockReturnValue(new Promise(() => {}));
      await render(<Processando />);

      await act(async () => { jest.advanceTimersByTime(ESPERA_ATE_AVISAR_MS - 1); });
      expect(screen.queryByText(AVISO)).toBeNull();

      await act(async () => { jest.advanceTimersByTime(1); });
      expect(screen.getByText(AVISO)).toBeTruthy();
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(AVISO);
    });

    test('se a resposta chega antes e a tela sai, o contador é cancelado e nada é anunciado', async () => {
      jest.useFakeTimers();
      let responder;
      comprovanteService.criar.mockReturnValue(new Promise((resolver) => { responder = resolver; }));
      const { unmount } = await render(<Processando />);

      await act(async () => { responder(criado('rapido')); });
      expect(router.replace).toHaveBeenCalledWith('/revisao/rapido');
      // No app, abrir a Revisão tira o Processando da tela.
      await unmount();
      await act(async () => { jest.advanceTimersByTime(60000); });

      expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
    });

    test('some quando o envio falha e volta a contar do zero no novo envio', async () => {
      jest.useFakeTimers();
      let falhar;
      comprovanteService.criar.mockReturnValueOnce(new Promise((_ok, rejeitar) => { falhar = rejeitar; }));
      await render(<Processando />);
      await act(async () => { jest.advanceTimersByTime(ESPERA_ATE_AVISAR_MS); });
      expect(screen.getByText(AVISO)).toBeTruthy();

      await act(async () => { falhar(erroHttp(503)); });
      expect(screen.queryByText(AVISO)).toBeNull();

      comprovanteService.criar.mockReturnValue(new Promise(() => {}));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
      expect(screen.queryByText(AVISO)).toBeNull();

      await act(async () => { jest.advanceTimersByTime(ESPERA_ATE_AVISAR_MS - 1); });
      expect(screen.queryByText(AVISO)).toBeNull();
      await act(async () => { jest.advanceTimersByTime(1); });
      expect(screen.getByText(AVISO)).toBeTruthy();
    });
  });
});
