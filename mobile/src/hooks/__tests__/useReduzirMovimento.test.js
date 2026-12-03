import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { useReduzirMovimento } from '../useReduzirMovimento';

describe('useReduzirMovimento', () => {
  let aoMudar;
  let remover;

  beforeEach(() => {
    remover = jest.fn();
    aoMudar = null;
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((evento, funcao) => {
      if (evento === 'reduceMotionChanged') aoMudar = funcao;
      return { remove: remover };
    });
  });

  test('começa em false e vira true quando o aparelho pede para reduzir movimento', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { result } = await renderHook(() => useReduzirMovimento());

    await waitFor(() => expect(result.current).toBe(true));
  });

  test('sem o ajuste ligado, continua false', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { result } = await renderHook(() => useReduzirMovimento());

    await waitFor(() => expect(AccessibilityInfo.isReduceMotionEnabled).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });

  test('acompanha a mudança do ajuste com o app aberto', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { result } = await renderHook(() => useReduzirMovimento());

    await act(async () => { aoMudar(true); });
    expect(result.current).toBe(true);

    await act(async () => { aoMudar(false); });
    expect(result.current).toBe(false);
  });

  test('se a consulta falhar, segue com animação (false) e sem erro', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(new Error('indisponível'));
    const { result } = await renderHook(() => useReduzirMovimento());

    await waitFor(() => expect(AccessibilityInfo.isReduceMotionEnabled).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });

  test('ao sair da tela, para de escutar', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { unmount } = await renderHook(() => useReduzirMovimento());

    await unmount();

    expect(remover).toHaveBeenCalledTimes(1);
  });
});
