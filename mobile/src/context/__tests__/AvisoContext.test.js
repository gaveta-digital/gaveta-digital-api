import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AvisoProvider, DURACAO_DO_AVISO, useAviso } from '../AvisoContext';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 20, left: 0 }),
}));

function Disparadores() {
  const { mostrarAviso, esconderAviso } = useAviso();

  return (
    <>
      <Pressable onPress={() => mostrarAviso('Comprovante salvo')}><Text>salvar</Text></Pressable>
      <Pressable onPress={() => mostrarAviso('Comprovante descartado')}><Text>descartar</Text></Pressable>
      <Pressable onPress={() => mostrarAviso('Falhou', 'erro')}><Text>erro</Text></Pressable>
      <Pressable onPress={() => mostrarAviso('   ')}><Text>vazio</Text></Pressable>
      <Pressable onPress={esconderAviso}><Text>esconder</Text></Pressable>
    </>
  );
}

async function montar(props) {
  await render(<AvisoProvider {...props}><Disparadores /></AvisoProvider>);
}

describe('AvisoProvider', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('não mostra nada até alguém pedir', async () => {
    await montar();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('mostra o aviso, anunciado ao leitor de tela', async () => {
    await montar();
    await fireEvent.press(screen.getByText('salvar'));

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Comprovante salvo')).toBeTruthy();
  });

  test(`some sozinho depois de ${DURACAO_DO_AVISO / 1000} segundos`, async () => {
    await montar();
    await fireEvent.press(screen.getByText('salvar'));

    await act(async () => { jest.advanceTimersByTime(DURACAO_DO_AVISO - 1); });
    expect(screen.getByText('Comprovante salvo')).toBeTruthy();

    await act(async () => { jest.advanceTimersByTime(1); });
    expect(screen.queryByText('Comprovante salvo')).toBeNull();
  });

  test('a duração pode ser escolhida', async () => {
    await montar({ duracao: 500 });
    await fireEvent.press(screen.getByText('salvar'));

    await act(async () => { jest.advanceTimersByTime(500); });
    expect(screen.queryByText('Comprovante salvo')).toBeNull();
  });

  test('um aviso novo substitui o anterior e reinicia a contagem', async () => {
    await montar();
    await fireEvent.press(screen.getByText('salvar'));
    await act(async () => { jest.advanceTimersByTime(2000); });

    await fireEvent.press(screen.getByText('descartar'));
    expect(screen.queryByText('Comprovante salvo')).toBeNull();
    expect(screen.getByText('Comprovante descartado')).toBeTruthy();

    // a contagem recomeçou: o segundo aviso ainda dura mais 500 ms depois destes 2,5 s
    await act(async () => { jest.advanceTimersByTime(2500); });
    expect(screen.getByText('Comprovante descartado')).toBeTruthy();

    await act(async () => { jest.advanceTimersByTime(500); });
    expect(screen.queryByText('Comprovante descartado')).toBeNull();
  });

  test('esconderAviso tira o aviso na hora', async () => {
    await montar();
    await fireEvent.press(screen.getByText('salvar'));
    await fireEvent.press(screen.getByText('esconder'));

    expect(screen.queryByText('Comprovante salvo')).toBeNull();
  });

  test('aceita o tipo erro', async () => {
    await montar();
    await fireEvent.press(screen.getByText('erro'));

    expect(screen.getByText('Falhou')).toBeTruthy();
  });

  test('texto vazio ou só com espaços é ignorado', async () => {
    await montar();
    await fireEvent.press(screen.getByText('vazio'));

    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('o aviso não bloqueia os toques nas telas (não recebe toques)', async () => {
    await montar();
    await fireEvent.press(screen.getByText('salvar'));

    expect(screen.getByRole('alert').props.pointerEvents).toBe('none');
  });

  test('useAviso fora do AvisoProvider avisa o erro de uso', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(render(<Disparadores />)).rejects.toThrow('useAviso precisa estar dentro de um AvisoProvider.');

    consoleSpy.mockRestore();
  });
});
