import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
import { AnelProcessando } from '../AnelProcessando';
import { Botao } from '../Botao';
import { EscurecimentoDaCamera } from '../EscurecimentoDaCamera';
import { EtapasProcessando } from '../EtapasProcessando';
import { MolduraCaptura } from '../MolduraCaptura';
import { calcularMoldura } from '../../utils/moldura';

const medir = (testID, width, height, y = 0) =>
  fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x: 0, y, width, height } } });

describe('MolduraCaptura', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  });

  test('antes de medir a área, não desenha nada', async () => {
    await render(<MolduraCaptura />);

    expect(screen.queryByTestId('moldura-da-camera')).toBeNull();
    expect(screen.queryByText('Enquadre o comprovante inteiro')).toBeNull();
  });

  test('depois de medir: quatro cantos, aviso da IA e instrução, sem pílulas de dicas e sem o texto antigo', async () => {
    await render(<MolduraCaptura />);
    await medir('area-da-moldura', 402, 620);

    expect(screen.getAllByTestId('canto-da-moldura')).toHaveLength(4);
    expect(screen.getByText('IA extração automática ativa')).toBeTruthy();
    expect(screen.getByText('Enquadre o comprovante inteiro')).toBeTruthy();
    expect(screen.queryByText(/Posicione o recibo/)).toBeNull();
    expect(screen.queryByLabelText(/Dicas para a foto/)).toBeNull();
    expect(screen.queryByText('Boa luz')).toBeNull();
  });

  test('o aviso da IA é lido por extenso, sem o símbolo "✦"', async () => {
    await render(<MolduraCaptura />);
    await medir('area-da-moldura', 402, 620);

    expect(screen.getByLabelText('Extração automática por inteligência artificial ativa')).toBeTruthy();
    expect(screen.queryByText(/✦/)).toBeNull();
  });

  test('o erro aparece como alerta e a moldura não muda de lugar', async () => {
    const { rerender } = await render(<MolduraCaptura />);
    await medir('area-da-moldura', 402, 620);
    const antes = screen.getByTestId('moldura-da-camera').props.style;

    await rerender(<MolduraCaptura mensagemErro="Não conseguimos ler o comprovante." />);

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Não conseguimos ler o comprovante.')).toBeTruthy();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Não conseguimos ler o comprovante.');
    expect(screen.queryByLabelText(/Dicas para a foto/)).toBeNull();
    expect(screen.getByTestId('moldura-da-camera').props.style).toEqual(antes);
  });

  test('a dica de como melhorar a foto só aparece junto do erro e quando pedida', async () => {
    const { rerender } = await render(<MolduraCaptura mensagemErro="Erro" />);
    await medir('area-da-moldura', 402, 620);
    expect(screen.queryByText(/Dica: boa luz/)).toBeNull();

    await rerender(<MolduraCaptura mensagemErro="Erro" comDicaDeFoto />);
    expect(screen.getByText('Dica: boa luz, o comprovante reto e inteiro, sem reflexo.')).toBeTruthy();

    await rerender(<MolduraCaptura comDicaDeFoto />);
    expect(screen.queryByText(/Dica: boa luz/)).toBeNull();
  });

  test('informa à câmera o retângulo da moldura em relação à tela (somando onde a área começa)', async () => {
    const aoMedirMoldura = jest.fn();
    await render(<MolduraCaptura aoMedirMoldura={aoMedirMoldura} />);

    await medir('area-da-moldura', 402, 620, 110);

    const m = calcularMoldura(402, 620);
    expect(aoMedirMoldura).toHaveBeenLastCalledWith({ x: m.esquerda, y: 110 + m.topo, width: m.largura, height: m.altura });
  });

  test('medir de novo com o mesmo tamanho não refaz o cálculo (sem laço de medidas)', async () => {
    const aoMedirMoldura = jest.fn();
    await render(<MolduraCaptura aoMedirMoldura={aoMedirMoldura} />);

    await medir('area-da-moldura', 402, 620, 110);
    await medir('area-da-moldura', 402, 620, 110);

    expect(aoMedirMoldura).toHaveBeenCalledTimes(1);
  });

  test('não captura toques (a câmera e os botões embaixo continuam acessíveis)', async () => {
    await render(<MolduraCaptura />);

    expect(screen.getByTestId('area-da-moldura').props.pointerEvents).toBe('none');
  });
});

describe('EscurecimentoDaCamera', () => {
  test('sem a moldura medida, escurece tudo por igual', async () => {
    await render(<EscurecimentoDaCamera retangulo={null} />);

    expect(screen.queryByTestId('recorte-da-moldura')).toBeNull();
    expect(screen.getByTestId('escurecimento-da-camera', ocultos)).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.55)' });
  });

  test('com a moldura e o tamanho da tela, escurece só o que está fora dela', async () => {
    await render(<EscurecimentoDaCamera retangulo={{ x: 74, y: 200, width: 255, height: 340 }} />);
    await fireEvent(screen.getByTestId('escurecimento-da-camera', ocultos), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 402, height: 874 } } });

    const recorte = screen.getByTestId('recorte-da-moldura', { includeHiddenElements: true });
    expect(recorte.props.d).toContain('M0 0H402V874H0Z');
    expect(recorte.props.d).toContain('M94 200');
    // A biblioteca de SVG converte "evenodd" no número 0 (nonzero seria 1).
    expect(recorte.props.fillRule).toBe(0);
  });

  test('não recebe toques', async () => {
    await render(<EscurecimentoDaCamera retangulo={null} />);

    expect(screen.getByTestId('escurecimento-da-camera', ocultos).props.pointerEvents).toBe('none');
  });
});

const ocultos = { includeHiddenElements: true };
const loopOriginal = Animated.loop;

describe('animações do Processando respeitam "reduzir movimento"', () => {
  let pararAnimacoes;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    pararAnimacoes = [];
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
    jest.spyOn(Animated, 'loop').mockImplementation((...argumentos) => {
      const animacao = loopOriginal(...argumentos);
      pararAnimacoes.push(jest.spyOn(animacao, 'stop'));
      return animacao;
    });
  });

  test('o anel gira normalmente quando o ajuste está desligado', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    await render(<AnelProcessando />);
    await waitFor(() => expect(AccessibilityInfo.isReduceMotionEnabled).toHaveBeenCalled());

    expect(Animated.loop).toHaveBeenCalled();
    expect(pararAnimacoes.every((parar) => !parar.mock.calls.length)).toBe(true);
  });

  test('o anel para quando o ajuste está ligado e não volta a girar', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await render(<AnelProcessando />);
    await waitFor(() => expect(pararAnimacoes[0]).toHaveBeenCalled());

    const giros = Animated.loop.mock.calls.length;
    expect(giros).toBe(1);
    expect(screen.getByRole('progressbar', { name: 'Processando o comprovante' })).toBeTruthy();
  });

  test('as três etapas ficam acesas e paradas com o ajuste ligado', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await render(<EtapasProcessando />);

    await waitFor(() => {
      ['Detectando texto', 'Validando campos', 'Categorizando'].forEach((texto) => {
        expect(screen.getByText(texto, { includeHiddenElements: true })).toHaveStyle({ opacity: 1 });
      });
    });
  });

  test('as etapas continuam escondidas do leitor de tela (são só visuais)', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    await render(<EtapasProcessando />);

    expect(screen.queryByText('Detectando texto')).toBeNull();
    expect(screen.getByText('Detectando texto', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('Botao em fundo escuro', () => {
  test.each(['destaque', 'translucido'])('variante %s mostra o título e responde ao toque', async (variante) => {
    const onPress = jest.fn();
    await render(<Botao titulo="Tentar de novo" variante={variante} icone="refresh" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('o destaque é ciano com texto azul-marinho (contraste)', async () => {
    await render(<Botao titulo="Ok" variante="destaque" />);

    expect(screen.getByRole('button', { name: 'Ok' })).toHaveStyle({ backgroundColor: '#5CD6EB' });
    expect(screen.getByText('Ok')).toHaveStyle({ color: '#1A237E' });
  });
});
