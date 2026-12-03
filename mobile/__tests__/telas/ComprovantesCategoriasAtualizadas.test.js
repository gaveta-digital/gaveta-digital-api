import { act, render, screen, waitFor } from '@testing-library/react-native';
import Comprovantes from '../../app/(tabs)/index';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';

// A Lista fica montada quando a pessoa vai para a aba Categorias e volta. Aqui o "voltar"
// é simulado chamando de novo o efeito de foco da tela.
let mockEfeitoDeFoco;

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
    useFocusEffect: (funcao) => {
      mockEfeitoDeFoco = funcao;
      React.useEffect(funcao, [funcao]);
    },
  };
});

jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ usuario: { nome: 'Carlos Mendes' } }),
}));
jest.mock('../../src/services/comprovanteService', () => ({
  comprovanteService: { listar: jest.fn(), resumo: jest.fn() },
}));
jest.mock('../../src/services/categoriaService', () => ({
  categoriaService: { listar: jest.fn() },
}));

const resposta = (dados) => ({ data: { status: 'sucesso', data: dados } });
const RESUMO = { mes: '2026-11', total: 100, quantidade: 1, porCategoria: [] };
const ITENS = [
  { id: 'a1', estabelecimento: 'Restaurante São Jorge', data: '2026-11-15', valor: 134.9, categoriaId: 'c1' },
  { id: 'a2', estabelecimento: 'Uber Brasil', data: '2026-11-14', valor: 23.9, categoriaId: 'c2' },
];

async function abrir(categorias) {
  comprovanteService.listar.mockResolvedValue(resposta(ITENS));
  comprovanteService.resumo.mockResolvedValue(resposta(RESUMO));
  categoriaService.listar.mockResolvedValue({ data: categorias });
  await render(<Comprovantes />);
  await screen.findByText('Restaurante São Jorge');
}

async function voltarParaAAba() {
  await act(async () => { mockEfeitoDeFoco(); });
}

describe('Lista de comprovantes depois de mexer em Categorias', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('categoria renomeada: o filtro e o nome no cartão mostram o nome novo ao voltar para a aba', async () => {
    await abrir([{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Transporte' }]);
    expect(screen.getByRole('button', { name: 'Alimentação' })).toBeTruthy();

    categoriaService.listar.mockResolvedValue({ data: [{ id: 'c1', nome: 'Comida' }, { id: 'c2', nome: 'Transporte' }] });
    await voltarParaAAba();

    expect(await screen.findByRole('button', { name: 'Comida' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Alimentação' })).toBeNull();
    expect(screen.queryByText('Alimentação')).toBeNull();
  });

  test('categoria nova aparece como filtro ao voltar para a aba', async () => {
    await abrir([{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Transporte' }]);

    categoriaService.listar.mockResolvedValue({
      data: [{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Transporte' }, { id: 'c3', nome: 'Saúde' }],
    });
    await voltarParaAAba();

    expect(await screen.findByRole('button', { name: 'Saúde' })).toBeTruthy();
  });

  test('categoria excluída some dos filtros ao voltar para a aba', async () => {
    await abrir([{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Transporte' }]);

    categoriaService.listar.mockResolvedValue({ data: [{ id: 'c1', nome: 'Alimentação' }] });
    await voltarParaAAba();

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Transporte' })).toBeNull());
    expect(screen.getByRole('button', { name: 'Alimentação' })).toBeTruthy();
  });

  test('se o filtro escolhido era da categoria excluída, volta para "Todos" e lista sem filtro', async () => {
    await abrir([{ id: 'c1', nome: 'Alimentação' }, { id: 'c2', nome: 'Transporte' }]);
    const { fireEvent } = require('@testing-library/react-native');
    await fireEvent.press(await screen.findByRole('button', { name: 'Transporte' }));
    await waitFor(() => expect(comprovanteService.listar).toHaveBeenLastCalledWith({ pagina: 1, limite: 20, categoriaId: 'c2' }));

    categoriaService.listar.mockResolvedValue({ data: [{ id: 'c1', nome: 'Alimentação' }] });
    await voltarParaAAba();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(true));
    await waitFor(() => expect(comprovanteService.listar).toHaveBeenLastCalledWith({ pagina: 1, limite: 20 }));
  });

  test('puxar a lista para atualizar também recarrega as categorias', async () => {
    await abrir([{ id: 'c1', nome: 'Alimentação' }]);
    categoriaService.listar.mockResolvedValue({ data: [{ id: 'c1', nome: 'Comida' }] });

    await act(async () => { screen.getByTestId('lista-de-comprovantes').props.refreshControl.props.onRefresh(); });

    expect(await screen.findByRole('button', { name: 'Comida' })).toBeTruthy();
  });

  test('se recarregar as categorias falhar, os filtros que já estavam continuam na tela', async () => {
    await abrir([{ id: 'c1', nome: 'Alimentação' }]);

    categoriaService.listar.mockRejectedValue(new Error('Network Error'));
    await voltarParaAAba();

    expect(screen.getByRole('button', { name: 'Alimentação' })).toBeTruthy();
  });
});
