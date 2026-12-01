import { Keyboard, Platform } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useTecladoVisivel } from '../useTecladoVisivel';

describe('useTecladoVisivel', () => {
  const ouvintes = {};
  const remover = jest.fn();

  beforeEach(() => {
    remover.mockClear();
    jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, funcao) => {
      ouvintes[evento] = funcao;
      return { remove: remover };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('começa com o teclado fechado', async () => {
    const { result } = await renderHook(() => useTecladoVisivel());

    expect(result.current).toBe(false);
  });

  test('no iOS acompanha keyboardWillShow e keyboardWillHide', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { result } = await renderHook(() => useTecladoVisivel());

    await act(async () => { ouvintes.keyboardWillShow(); });
    expect(result.current).toBe(true);

    await act(async () => { ouvintes.keyboardWillHide(); });
    expect(result.current).toBe(false);
  });

  test('no Android acompanha keyboardDidShow e keyboardDidHide', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const { result } = await renderHook(() => useTecladoVisivel());

    await act(async () => { ouvintes.keyboardDidShow(); });
    expect(result.current).toBe(true);

    await act(async () => { ouvintes.keyboardDidHide(); });
    expect(result.current).toBe(false);
  });

  test('ao sair da tela, remove os dois ouvintes', async () => {
    const { unmount } = await renderHook(() => useTecladoVisivel());

    await unmount();

    expect(remover).toHaveBeenCalledTimes(2);
  });
});
