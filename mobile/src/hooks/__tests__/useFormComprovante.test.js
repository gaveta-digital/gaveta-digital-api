import { act, renderHook } from '@testing-library/react-native';
import { useFormComprovante } from '../useFormComprovante';

const LIDO = {
  id: 'comp-1',
  estabelecimento: 'Restaurante São Jorge',
  data: '2026-11-14',
  valor: 134.9,
  categoriaId: 'c1',
  observacoes: null,
};
const NAO_LIDO = { ...LIDO, estabelecimento: null, data: null, valor: null };
const CATEGORIAS = [{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Transporte' }];

describe('useFormComprovante', () => {
  test('começa com os dados lidos pela IA, em texto', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));

    expect(result.current.valores).toEqual({
      estabelecimento: 'Restaurante São Jorge',
      data: '2026-11-14',
      valor: '134,90',
      categoriaId: 'c1',
      observacoes: '',
    });
    expect(result.current.erros).toEqual({});
    expect(result.current.alterado).toBe(false);
    expect(result.current.alteracoes).toEqual({});
  });

  test('alterar um campo atualiza o valor e passa a mostrar só ele nas alterações', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));

    await act(async () => { result.current.alterar('valor', '150,50'); });

    expect(result.current.valores.valor).toBe('150,50');
    expect(result.current.alterado).toBe(true);
    expect(result.current.alteracoes).toEqual({ valor: 150.5 });
  });

  test('voltar ao valor original desfaz a alteração', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));

    await act(async () => { result.current.alterar('estabelecimento', 'Outro'); });
    expect(result.current.alterado).toBe(true);

    await act(async () => { result.current.alterar('estabelecimento', 'Restaurante São Jorge'); });
    expect(result.current.alterado).toBe(false);
  });

  test('destaca o que a IA não leu e tira o destaque ao preencher', async () => {
    const { result } = await renderHook(() => useFormComprovante(NAO_LIDO));

    expect(result.current.destacar).toEqual({ estabelecimento: true, data: true, valor: true });

    await act(async () => { result.current.alterar('data', '2026-11-10'); });

    expect(result.current.destacar).toEqual({ estabelecimento: true, data: false, valor: true });
  });

  test('validar com tudo certo devolve true e sem erros', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));
    let ok;

    await act(async () => { ok = result.current.validar(CATEGORIAS); });

    expect(ok).toBe(true);
    expect(result.current.erros).toEqual({});
  });

  test('validar com erro devolve false e guarda os erros por campo', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));
    await act(async () => { result.current.alterar('valor', '0'); });
    await act(async () => { result.current.alterar('data', '2999-01-01'); });
    let ok;

    await act(async () => { ok = result.current.validar(CATEGORIAS); });

    expect(ok).toBe(false);
    expect(result.current.erros).toEqual({
      valor: 'O valor deve ser maior que zero.',
      data: 'A data não pode ser futura.',
    });
  });

  test('validar confere se a categoria é uma das do usuário', async () => {
    const { result } = await renderHook(() => useFormComprovante({ ...LIDO, categoriaId: 'de-outro' }));
    let ok;

    await act(async () => { ok = result.current.validar(CATEGORIAS); });

    expect(ok).toBe(false);
    expect(result.current.erros.categoriaId).toMatch('Categoria inválida');
  });

  test('mexer em um campo limpa só o erro dele', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));
    await act(async () => { result.current.alterar('valor', '0'); });
    await act(async () => { result.current.alterar('data', '2999-01-01'); });
    await act(async () => { result.current.validar(CATEGORIAS); });

    await act(async () => { result.current.alterar('valor', '10'); });

    expect(result.current.erros).toEqual({ data: 'A data não pode ser futura.' });
  });

  test('definirErros mostra erros que vieram da API', async () => {
    const { result } = await renderHook(() => useFormComprovante(LIDO));

    await act(async () => { result.current.definirErros({ estabelecimento: 'Texto da API' }); });

    expect(result.current.erros).toEqual({ estabelecimento: 'Texto da API' });
  });

  describe('validação ao vivo', () => {
    test('antes da primeira tentativa, nenhum erro aparece mesmo com dado inválido', async () => {
      const { result } = await renderHook(() => useFormComprovante(LIDO));

      await act(async () => { result.current.alterar('valor', '0'); });

      expect(result.current.tentou).toBe(false);
      expect(result.current.erros).toEqual({});
    });

    test('depois da primeira tentativa, o erro some assim que o campo fica certo, sem salvar de novo', async () => {
      const { result } = await renderHook(() => useFormComprovante(LIDO));
      await act(async () => { result.current.alterar('valor', '0'); });
      await act(async () => { result.current.validar(CATEGORIAS); });
      expect(result.current.erros.valor).toBe('O valor deve ser maior que zero.');

      await act(async () => { result.current.alterar('valor', '1.200'); });

      expect(result.current.erros).toEqual({});
    });

    test('um erro novo aparece ao digitar, depois da primeira tentativa', async () => {
      const { result } = await renderHook(() => useFormComprovante(LIDO));
      await act(async () => { result.current.validar(CATEGORIAS); });
      expect(result.current.erros).toEqual({});

      await act(async () => { result.current.alterar('data', '2999-01-01'); });

      expect(result.current.erros).toEqual({ data: 'A data não pode ser futura.' });
    });

    test('erro vindo da API some ao alterar o campo', async () => {
      const { result } = await renderHook(() => useFormComprovante(LIDO));
      await act(async () => { result.current.definirErros({ estabelecimento: 'Texto da API' }); });
      expect(result.current.erros).toEqual({ estabelecimento: 'Texto da API' });

      await act(async () => { result.current.alterar('estabelecimento', 'Outro'); });

      expect(result.current.erros).toEqual({});
    });

    test('a validação usa a lista de categorias informada na tentativa', async () => {
      const { result } = await renderHook(() => useFormComprovante({ ...LIDO, categoriaId: 'de-outro' }));
      await act(async () => { result.current.validar(CATEGORIAS); });
      expect(result.current.erros.categoriaId).toMatch('Categoria inválida');

      await act(async () => { result.current.alterar('categoriaId', 'c2'); });

      expect(result.current.erros).toEqual({});
    });
  });
});
