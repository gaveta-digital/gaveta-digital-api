import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, Linking } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import Captura from '../../app/captura';
import { prepararImagemParaEnvio } from '../../src/utils/imagem';

let mockParametros = {};
let mockPermissao = { granted: true, status: 'granted', canAskAgain: true };
const mockPedirPermissao = jest.fn();
const mockTirarFoto = jest.fn();
let mockPropsDaCamera = null;
let mockAvisarPronta = true;

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: () => mockParametros,
}));

jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  const CameraView = React.forwardRef((props, ref) => {
    mockPropsDaCamera = props;
    React.useImperativeHandle(ref, () => ({ takePictureAsync: (...a) => mockTirarFoto(...a) }));
    React.useEffect(() => {
      if (mockAvisarPronta) props.onCameraReady?.();
    }, []);
    return React.createElement(View, { testID: 'camera' });
  });
  return { CameraView, useCameraPermissions: () => [mockPermissao, mockPedirPermissao] };
});

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Medium: 'medium' },
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('../../src/utils/imagem', () => ({ prepararImagemParaEnvio: jest.fn() }));

const FOTO = { uri: 'file:///foto.jpg', width: 3000, height: 4000 };

describe('Tela de Captura', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParametros = {};
    mockPermissao = { granted: true, status: 'granted', canAskAgain: true };
    mockAvisarPronta = true;
    mockPropsDaCamera = null;
    router.canGoBack.mockReturnValue(true);
    mockTirarFoto.mockResolvedValue(FOTO);
    prepararImagemParaEnvio.mockResolvedValue({ uri: 'file:///preparada.jpg' });
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  });

  describe('com a câmera liberada', () => {
    test('mostra a câmera e a instrução, sem as pílulas de dicas (elas só aparecem com o erro)', async () => {
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      expect(screen.getByTestId('camera')).toBeTruthy();
      expect(screen.getByText('Enquadre o comprovante inteiro')).toBeTruthy();
      expect(screen.queryByLabelText(/Dicas para a foto/)).toBeNull();
      expect(screen.queryByText('Boa luz')).toBeNull();
    });

    test('depois de medir a moldura, o escurecimento recorta o buraco no lugar dela', async () => {
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });
      await fireEvent(screen.getByTestId('escurecimento-da-camera', { includeHiddenElements: true }), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 874 } } });

      const recorte = screen.getByTestId('recorte-da-moldura', { includeHiddenElements: true });
      // moldura de 255 x 340, 74 de margem à esquerda e 100 + 99 de distância do topo
      expect(recorte.props.d).toContain('M94 199');
    });

    test('o botão de fechar volta; sem para onde voltar, vai para o início', async () => {
      await render(<Captura />);
      await fireEvent.press(screen.getByRole('button', { name: 'Fechar a câmera' }));
      expect(router.back).toHaveBeenCalledTimes(1);

      router.canGoBack.mockReturnValue(false);
      await fireEvent.press(screen.getByRole('button', { name: 'Fechar a câmera' }));
      expect(router.replace).toHaveBeenCalledWith('/');
    });
  });

  describe('lanterna', () => {
    test('liga e desliga, avisando o estado e acendendo a lanterna da câmera', async () => {
      await render(<Captura />);
      expect(mockPropsDaCamera.enableTorch).toBe(false);

      await fireEvent.press(screen.getByRole('button', { name: 'Ligar a lanterna' }));

      expect(mockPropsDaCamera.enableTorch).toBe(true);
      const ligada = screen.getByRole('button', { name: 'Desligar a lanterna' });
      expect(ligada.props.accessibilityState).toEqual({ selected: true });

      await fireEvent.press(ligada);
      expect(mockPropsDaCamera.enableTorch).toBe(false);
    });
  });

  describe('disparador', () => {
    test('tira a foto, vibra, prepara a imagem e segue para o Processando', async () => {
      await render(<Captura />);

      await fireEvent.press(screen.getByRole('button', { name: 'Tirar foto' }));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/processando', params: { uri: 'file:///preparada.jpg' } }));
      expect(Haptics.impactAsync).toHaveBeenCalledWith('medium');
      expect(mockTirarFoto).toHaveBeenCalledWith({ quality: 0.9 });
      expect(prepararImagemParaEnvio).toHaveBeenCalledWith(FOTO);
    });

    test('antes de a câmera avisar que está pronta, fica desabilitado e não tira a foto', async () => {
      mockAvisarPronta = false;
      await render(<Captura />);

      const disparador = screen.getByRole('button', { name: 'Tirar foto' });
      expect(disparador.props.accessibilityState.disabled).toBe(true);
      await fireEvent.press(disparador);
      expect(mockTirarFoto).not.toHaveBeenCalled();

      await act(async () => { mockPropsDaCamera.onCameraReady(); });
      expect(screen.getByRole('button', { name: 'Tirar foto' }).props.accessibilityState.disabled).toBe(false);
    });

    test('enquanto tira a foto, anuncia "Tirando a foto" e ignora o segundo toque', async () => {
      mockTirarFoto.mockReturnValue(new Promise(() => {}));
      await render(<Captura />);

      await fireEvent.press(screen.getByRole('button', { name: 'Tirar foto' }));

      const ocupado = screen.getByRole('button', { name: 'Tirando a foto' });
      expect(ocupado.props.accessibilityState).toEqual({ disabled: true, busy: true });
      await fireEvent.press(ocupado);
      expect(mockTirarFoto).toHaveBeenCalledTimes(1);
    });

    test('se a foto falhar, mostra o erro (sem a dica de leitura) e libera o botão', async () => {
      mockTirarFoto.mockRejectedValue(new Error('câmera'));
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      await fireEvent.press(screen.getByRole('button', { name: 'Tirar foto' }));

      await screen.findByText('Não foi possível tirar a foto. Tente de novo.');
      expect(screen.queryByText(/Dica: boa luz/)).toBeNull();
      expect(screen.getByRole('button', { name: 'Tirar foto' }).props.accessibilityState.disabled).toBe(false);
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('se preparar a imagem falhar, mostra o erro e fica na câmera', async () => {
      prepararImagemParaEnvio.mockRejectedValue(new Error('manipulador'));
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      await fireEvent.press(screen.getByRole('button', { name: 'Tirar foto' }));

      await screen.findByText('Não foi possível preparar a imagem. Tente outra foto.');
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('se a vibração não existir, a foto sai do mesmo jeito', async () => {
      Haptics.impactAsync.mockImplementationOnce(() => { throw new Error('sem vibração'); });
      await render(<Captura />);

      await fireEvent.press(screen.getByRole('button', { name: 'Tirar foto' }));

      await waitFor(() => expect(router.replace).toHaveBeenCalled());
    });
  });

  describe('galeria', () => {
    test('escolher uma foto segue para o Processando', async () => {
      ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [FOTO] });
      await render(<Captura />);

      await fireEvent.press(screen.getByRole('button', { name: 'Escolher da galeria' }));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/processando', params: { uri: 'file:///preparada.jpg' } }));
      expect(prepararImagemParaEnvio).toHaveBeenCalledWith(FOTO);
    });

    test('cancelar a escolha não faz nada nem mostra erro', async () => {
      ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
      await render(<Captura />);

      await fireEvent.press(screen.getByRole('button', { name: 'Escolher da galeria' }));

      await waitFor(() => expect(screen.getByRole('button', { name: 'Escolher da galeria' }).props.accessibilityState.disabled).toBe(false));
      expect(router.replace).not.toHaveBeenCalled();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    test('se a galeria não abrir, avisa para conferir a permissão', async () => {
      ImagePicker.launchImageLibraryAsync.mockRejectedValue(new Error('permissão'));
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      await fireEvent.press(screen.getByRole('button', { name: 'Escolher da galeria' }));

      await screen.findByText('Não foi possível abrir a galeria. Confira a permissão do app nos ajustes.');
    });

    test('tem uma dica para o leitor de tela e vira desabilitada enquanto escolhe', async () => {
      ImagePicker.launchImageLibraryAsync.mockReturnValue(new Promise(() => {}));
      await render(<Captura />);
      expect(screen.getByRole('button', { name: 'Escolher da galeria' }).props.accessibilityHint).toBe('Abre suas fotos para escolher um comprovante');

      await fireEvent.press(screen.getByRole('button', { name: 'Escolher da galeria' }));

      expect(screen.getByRole('button', { name: 'Escolher da galeria' }).props.accessibilityState.disabled).toBe(true);
    });
  });

  describe('erro vindo do Processando (leitura falhou)', () => {
    test('mostra o aviso vermelho com a dica de como melhorar a foto', async () => {
      mockParametros = { erro: 'Não conseguimos ler o comprovante. Tente uma foto mais nítida.', ilegivel: '1' };
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByText('Não conseguimos ler o comprovante. Tente uma foto mais nítida.')).toBeTruthy();
      expect(screen.getByText('Dica: boa luz, o comprovante reto e inteiro, sem reflexo.')).toBeTruthy();
      expect(screen.queryByLabelText(/Dicas para a foto/)).toBeNull();
    });

    test('sem o sinal de leitura falha, mostra o erro sem a dica', async () => {
      mockParametros = { erro: 'Outro erro' };
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      expect(screen.getByText('Outro erro')).toBeTruthy();
      expect(screen.queryByText(/Dica: boa luz/)).toBeNull();
    });

    test('ao tirar outra foto, o erro e a dica somem', async () => {
      mockParametros = { erro: 'Não conseguimos ler.', ilegivel: '1' };
      mockTirarFoto.mockReturnValue(new Promise(() => {}));
      await render(<Captura />);
      await fireEvent(screen.getByTestId('area-da-moldura'), 'layout', { nativeEvent: { layout: { x: 0, y: 100, width: 402, height: 620 } } });

      await fireEvent.press(screen.getByRole('button', { name: 'Tirar foto' }));

      expect(screen.queryByText('Não conseguimos ler.')).toBeNull();
      expect(screen.queryByText(/Dica: boa luz/)).toBeNull();
    });
  });

  describe('permissão da câmera', () => {
    test('primeira vez (indefinida): pede a permissão ao abrir, uma vez só', async () => {
      mockPermissao = { granted: false, status: 'undetermined', canAskAgain: true };
      await render(<Captura />);

      expect(mockPedirPermissao).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('camera')).toBeNull();
      expect(screen.queryByText('Precisamos da câmera')).toBeNull();
    });

    describe('negada', () => {
      beforeEach(() => {
        mockPermissao = { granted: false, status: 'denied', canAskAgain: true };
      });

      test('explica o motivo, não mostra a câmera nem o disparador, e deixa a galeria', async () => {
        await render(<Captura />);

        expect(screen.getByRole('header', { name: 'Precisamos da câmera' })).toBeTruthy();
        expect(screen.queryByTestId('camera')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Tirar foto' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Ligar a lanterna' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Escolher da galeria' })).toBeTruthy();
      });

      test('"Abrir ajustes" leva aos ajustes do celular e tem uma dica para o leitor de tela', async () => {
        jest.spyOn(Linking, 'openSettings').mockResolvedValue();
        await render(<Captura />);

        const botao = screen.getByRole('button', { name: 'Abrir ajustes' });
        expect(botao.props.accessibilityHint).toBe('Abre os ajustes do celular para liberar a câmera');
        await fireEvent.press(botao);

        expect(Linking.openSettings).toHaveBeenCalledTimes(1);
      });

      test('os botões ficam centralizados (alignSelf "center"); com "stretch" e largura máxima colavam na esquerda', async () => {
        await render(<Captura />);

        expect(screen.getByTestId('acoes-sem-permissao')).toHaveStyle({ alignSelf: 'center', width: '100%', maxWidth: 320 });
      });

      test('"Permitir câmera" só aparece se ainda dá para perguntar', async () => {
        await render(<Captura />);
        await fireEvent.press(screen.getByRole('button', { name: 'Permitir câmera' }));
        expect(mockPedirPermissao).toHaveBeenCalledTimes(1);
      });

      test('sem como perguntar de novo, só os ajustes', async () => {
        mockPermissao = { granted: false, status: 'denied', canAskAgain: false };
        await render(<Captura />);

        expect(screen.queryByRole('button', { name: 'Permitir câmera' })).toBeNull();
        expect(screen.getByRole('button', { name: 'Abrir ajustes' })).toBeTruthy();
      });
    });

    describe('ao voltar para o app', () => {
      let aoMudarEstado;

      beforeEach(() => {
        aoMudarEstado = null;
        jest.spyOn(AppState, 'addEventListener').mockImplementation((evento, funcao) => {
          if (evento === 'change') aoMudarEstado = funcao;
          return { remove: jest.fn() };
        });
      });

      test('negada: confere de novo se foi liberada nos ajustes', async () => {
        mockPermissao = { granted: false, status: 'denied', canAskAgain: false };
        await render(<Captura />);

        await act(async () => { aoMudarEstado('active'); });

        expect(mockPedirPermissao).toHaveBeenCalledTimes(1);
      });

      test('com a pergunta do sistema aberta (indefinida), não pede de novo', async () => {
        mockPermissao = { granted: false, status: 'undetermined', canAskAgain: true };
        await render(<Captura />);
        mockPedirPermissao.mockClear();

        await act(async () => { aoMudarEstado('active'); });

        expect(mockPedirPermissao).not.toHaveBeenCalled();
      });

      test('já liberada: não pede nada', async () => {
        await render(<Captura />);

        await act(async () => { aoMudarEstado('active'); });

        expect(mockPedirPermissao).not.toHaveBeenCalled();
      });
    });
  });
});
