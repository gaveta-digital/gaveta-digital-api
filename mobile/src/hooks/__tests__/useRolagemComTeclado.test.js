import { Keyboard, Platform } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { posicaoDeRolagem, useRolagemComTeclado } from '../useRolagemComTeclado';

describe('posicaoDeRolagem (para onde rolar para o bloco ficar visível)', () => {
  const visivel = 400;

  test('bloco já visível: não rola', () => {
    expect(posicaoDeRolagem({ bloco: { y: 100, altura: 130 }, rolagemY: 0, alturaVisivel: visivel })).toBeNull();
  });

  test('bloco atrás do teclado (abaixo da área visível): rola o suficiente para a base aparecer', () => {
    // base do bloco = 500 + 130 + 12 = 642; área visível termina em 0 + 400
    expect(posicaoDeRolagem({ bloco: { y: 500, altura: 130 }, rolagemY: 0, alturaVisivel: visivel })).toBe(642 - 400);
  });

  test('bloco acima da área visível: rola de volta para o topo dele', () => {
    expect(posicaoDeRolagem({ bloco: { y: 100, altura: 130 }, rolagemY: 300, alturaVisivel: visivel })).toBe(88);
  });

  test('bloco maior que a área visível: mostra o topo dele', () => {
    expect(posicaoDeRolagem({ bloco: { y: 300, altura: 500 }, rolagemY: 0, alturaVisivel: visivel })).toBe(288);
  });

  test('nunca rola para posição negativa', () => {
    expect(posicaoDeRolagem({ bloco: { y: 5, altura: 130 }, rolagemY: 50, alturaVisivel: visivel })).toBe(0);
  });

  test('com a rolagem já avançada, só rola se o bloco ainda estiver coberto', () => {
    expect(posicaoDeRolagem({ bloco: { y: 500, altura: 130 }, rolagemY: 260, alturaVisivel: visivel })).toBeNull();
    expect(posicaoDeRolagem({ bloco: { y: 500, altura: 130 }, rolagemY: 200, alturaVisivel: visivel })).toBe(242);
  });
});

describe('useRolagemComTeclado', () => {
  const ouvintes = {};
  const remover = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    remover.mockClear();
    jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, funcao) => {
      ouvintes[evento] = funcao;
      return { remove: remover };
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function montar(sistema) {
    jest.replaceProperty(Platform, 'OS', sistema);
    const resultado = await renderHook(() => useRolagemComTeclado());
    const rolagem = { scrollTo: jest.fn() };
    resultado.result.current.propsDaRolagem.ref.current = rolagem;
    await act(async () => {
      resultado.result.current.propsDaRolagem.onLayout({ nativeEvent: { layout: { height: 700 } } });
      resultado.result.current.propsDaRolagem.onScroll({ nativeEvent: { contentOffset: { y: 0 } } });
    });
    return { ...resultado, rolagem };
  }

  test('começa com o teclado fechado e sem espaço extra', async () => {
    const { result } = await montar('ios');

    expect(result.current.tecladoVisivel).toBe(false);
    expect(result.current.espacoDoTeclado).toBe(0);
  });

  test('iOS: o espaço do teclado é a altura dele e volta a zero ao fechar', async () => {
    const { result } = await montar('ios');

    await act(async () => { ouvintes.keyboardWillShow({ endCoordinates: { height: 336 } }); });
    expect(result.current.tecladoVisivel).toBe(true);
    expect(result.current.espacoDoTeclado).toBe(336);

    await act(async () => { ouvintes.keyboardWillHide(); });
    expect(result.current.tecladoVisivel).toBe(false);
    expect(result.current.espacoDoTeclado).toBe(0);
  });

  test('Android: não abre espaço (o sistema redimensiona a tela), mas sabe que o teclado abriu', async () => {
    const { result } = await montar('android');

    await act(async () => { ouvintes.keyboardDidShow({ endCoordinates: { height: 300 } }); });

    expect(result.current.tecladoVisivel).toBe(true);
    expect(result.current.espacoDoTeclado).toBe(0);
  });

  test('iOS: focar um campo baixo rola, quando o teclado abre, para o bloco ficar acima dele', async () => {
    const { result, rolagem } = await montar('ios');

    await act(async () => { result.current.aoFocarBloco({ y: 600, altura: 150 }); });
    expect(rolagem.scrollTo).not.toHaveBeenCalled(); // o teclado ainda não abriu

    await act(async () => { ouvintes.keyboardWillShow({ endCoordinates: { height: 336 } }); });
    await act(async () => { jest.advanceTimersByTime(100); });

    // área visível = 700 - 336 = 364; base = 600 + 150 + 12 = 762
    expect(rolagem.scrollTo).toHaveBeenCalledWith({ y: 762 - 364, animated: true });
  });

  test('iOS: campo que já fica acima do teclado não provoca rolagem', async () => {
    const { result, rolagem } = await montar('ios');

    await act(async () => { result.current.aoFocarBloco({ y: 20, altura: 150 }); });
    await act(async () => { ouvintes.keyboardWillShow({ endCoordinates: { height: 336 } }); });
    await act(async () => { jest.advanceTimersByTime(100); });

    expect(rolagem.scrollTo).not.toHaveBeenCalled();
  });

  test('com o teclado já aberto, trocar de campo rola na hora para o novo bloco', async () => {
    const { result, rolagem } = await montar('ios');
    await act(async () => { ouvintes.keyboardWillShow({ endCoordinates: { height: 336 } }); });

    await act(async () => { result.current.aoFocarBloco({ y: 600, altura: 150 }); });
    await act(async () => { jest.advanceTimersByTime(100); });

    expect(rolagem.scrollTo).toHaveBeenCalledWith({ y: 762 - 364, animated: true });
  });

  test('Android: rola sem esperar a altura do teclado, usando a área já redimensionada', async () => {
    const { result, rolagem } = await montar('android');
    await act(async () => {
      result.current.propsDaRolagem.onLayout({ nativeEvent: { layout: { height: 380 } } });
      result.current.aoFocarBloco({ y: 600, altura: 150 });
    });
    await act(async () => { jest.advanceTimersByTime(100); });

    expect(rolagem.scrollTo).toHaveBeenCalledWith({ y: 762 - 380, animated: true });
  });

  test('acompanha a rolagem atual: se o usuário já rolou até o bloco, não rola de novo', async () => {
    const { result, rolagem } = await montar('ios');
    await act(async () => {
      result.current.propsDaRolagem.onScroll({ nativeEvent: { contentOffset: { y: 400 } } });
      ouvintes.keyboardWillShow({ endCoordinates: { height: 336 } });
      result.current.aoFocarBloco({ y: 600, altura: 150 });
    });
    await act(async () => { jest.advanceTimersByTime(200); });

    expect(rolagem.scrollTo).not.toHaveBeenCalled();
  });

  test('ao sair da tela, remove os dois ouvintes do teclado', async () => {
    const { unmount } = await montar('ios');

    await unmount();

    expect(remover).toHaveBeenCalledTimes(2);
  });
});
