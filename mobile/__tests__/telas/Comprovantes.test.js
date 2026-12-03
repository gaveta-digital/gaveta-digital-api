import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import Comprovantes from '../../app/(tabs)/index';
import { ESPACO_PARA_O_BOTAO } from '../../src/components/BotaoCamera';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { push: jest.fn(), replace: jest.fn(), navigate: jest.fn() },
    useFocusEffect: (funcao) => React.useEffect(funcao, [funcao]),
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

const CATEGORIAS = [
  { id: 'c1', nome: 'Alimentação' },
  { id: 'c2', nome: 'Transporte' },
];

const ITENS = [
  { id: 'a1', estabelecimento: 'Restaurante São Jorge', data: '2026-11-15', valor: 134.9, categoriaId: 'c1' },
  { id: 'a2', estabelecimento: 'Uber Brasil', data: '2026-09-14', valor: 23.9, categoriaId: 'c2' },
  { id: 'a3', estabelecimento: null, data: null, valor: null, categoriaId: 'c1' },
];

const RESUMO = { mes: '2026-11', total: 274.8, quantidade: 4, porCategoria: [] };

const resposta = (dados) => ({ data: { status: 'sucesso', data: dados } });

async function abrir({ itens = ITENS, resumo = RESUMO } = {}) {
  comprovanteService.listar.mockResolvedValue(resposta(itens));
  comprovanteService.resumo.mockResolvedValue(resposta(resumo));
  categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
  await render(<Comprovantes />);
  await screen.findByText('Restaurante São Jorge');
}

describe('Tela de Comprovantes (Lista)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('topo', () => {
    test('mostra "Olá," e o nome completo uma vez só (sem repetir o primeiro nome)', async () => {
      await abrir();

      expect(screen.getByText('Olá,')).toBeTruthy();
      expect(screen.getByRole('header', { name: 'Carlos Mendes' })).toBeTruthy();
      expect(screen.queryByText('Olá, Carlos')).toBeNull();
      expect(screen.getAllByText(/Carlos/)).toHaveLength(1);
    });

    test('o círculo das iniciais é um botão que leva à aba Perfil', async () => {
      await abrir();

      expect(screen.getByText('CM')).toBeTruthy();
      const botao = screen.getByRole('button', { name: 'Abrir meu perfil' });
      expect(botao.props.accessibilityHint).toBe('Vai para a aba Perfil');

      await fireEvent.press(botao);

      expect(router.navigate).toHaveBeenCalledWith('/perfil');
    });

    test('o azul do topo se estende acima da tela, para não aparecer cinza ao puxar a lista para baixo', async () => {
      await abrir();

      const estilo = screen.getByTestId('azul-acima-do-topo').props.style;
      expect(estilo).toMatchObject({ position: 'absolute', top: -1000, height: 1000, backgroundColor: '#1A237E' });
      expect(screen.getByTestId('azul-acima-do-topo').props.pointerEvents).toBe('none');
    });

    test('mostra o resumo do mês e abre o Resumo ao tocar', async () => {
      await abrir();

      expect(screen.getByText('R$ 274,80')).toBeTruthy();
      expect(screen.getByText('Resumo de Novembro 2026')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: /^Resumo de Novembro 2026/ }));
      expect(router.push).toHaveBeenCalledWith('/resumo');
    });

    test('erro no resumo: mensagem e "Tentar de novo" dentro do cartão, sem derrubar a lista', async () => {
      comprovanteService.listar.mockResolvedValue(resposta(ITENS));
      comprovanteService.resumo.mockRejectedValueOnce(new Error('Network Error'));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<Comprovantes />);

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
      expect(screen.getByText('Restaurante São Jorge')).toBeTruthy();

      comprovanteService.resumo.mockResolvedValue(resposta(RESUMO));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
      expect(await screen.findByText('R$ 274,80')).toBeTruthy();
    });
  });

  describe('itens', () => {
    test('cada comprovante é um cartão com nome, data, categoria e valor', async () => {
      await abrir();

      expect(screen.getByText('R$ 134,90')).toBeTruthy();
      expect(screen.getByText('15 Nov 2026')).toBeTruthy();
      expect(screen.getByText('14 Set 2026')).toBeTruthy();
      expect(screen.getByText('Uber Brasil')).toBeTruthy();
    });

    test('item sem dados mostra "Sem nome", "Sem data" e "Sem valor"', async () => {
      await abrir();

      expect(screen.getByText('Sem nome')).toBeTruthy();
      expect(screen.getByText('Sem data')).toBeTruthy();
      expect(screen.getByText('Sem valor')).toBeTruthy();
    });

    test('tocar em um item abre o detalhe dele', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: /^Uber Brasil/ }));

      expect(router.push).toHaveBeenCalledWith('/comprovante/a2');
    });

    test('arrastar a lista fecha o teclado da busca, e tocar num item com o teclado aberto funciona', async () => {
      await abrir();

      const lista = screen.getByTestId('lista-de-comprovantes');
      expect(lista.props.keyboardDismissMode).toBe('on-drag');
      expect(lista.props.keyboardShouldPersistTaps).toBe('handled');
    });

    test('a lista reserva espaço no fim para o botão da câmera não cobrir o último item', async () => {
      await abrir();

      expect(screen.getByTestId('lista-de-comprovantes').props.contentContainerStyle.paddingBottom).toBe(ESPACO_PARA_O_BOTAO);
    });

    test('resposta fora do formato: "Recebemos uma resposta inválida do servidor."', async () => {
      comprovanteService.listar.mockResolvedValue({ data: { data: { nao: 'e lista' } } });
      comprovanteService.resumo.mockResolvedValue(resposta(RESUMO));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<Comprovantes />);

      expect(await screen.findByText('Recebemos uma resposta inválida do servidor.')).toBeTruthy();
    });

    test('sem conexão ao carregar: mensagem e "Tentar de novo" que recarrega', async () => {
      comprovanteService.listar.mockRejectedValueOnce(new Error('Network Error'));
      comprovanteService.resumo.mockResolvedValue(resposta(RESUMO));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<Comprovantes />);

      const tentar = await screen.findAllByRole('button', { name: 'Tentar de novo' });
      comprovanteService.listar.mockResolvedValue(resposta(ITENS));
      await fireEvent.press(tentar.at(-1));

      expect(await screen.findByText('Restaurante São Jorge')).toBeTruthy();
    });
  });

  describe('filtro por categoria', () => {
    test('mostra "Todos" (selecionado) e uma pílula por categoria', async () => {
      await abrir();

      expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(true);
      expect(await screen.findByRole('button', { name: 'Transporte' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Alimentação' })).toBeTruthy();
    });

    test('tocar em uma categoria filtra pela API e marca a pílula', async () => {
      await abrir();
      comprovanteService.listar.mockResolvedValue(resposta([ITENS[1]]));

      await fireEvent.press(await screen.findByRole('button', { name: 'Transporte' }));

      await waitFor(() => expect(comprovanteService.listar).toHaveBeenLastCalledWith({ pagina: 1, limite: 20, categoriaId: 'c2' }));
      expect(screen.getByRole('button', { name: 'Transporte' }).props.accessibilityState.selected).toBe(true);
      expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(false);
    });

    test('"Todos" volta a listar sem filtro', async () => {
      await abrir();
      comprovanteService.listar.mockResolvedValue(resposta([ITENS[1]]));
      await fireEvent.press(await screen.findByRole('button', { name: 'Transporte' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Transporte' }).props.accessibilityState.selected).toBe(true));

      await fireEvent.press(screen.getByRole('button', { name: 'Todos' }));

      await waitFor(() => expect(comprovanteService.listar).toHaveBeenLastCalledWith({ pagina: 1, limite: 20 }));
    });
  });

  describe('busca', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('espera a pessoa parar de digitar e busca pelo texto, sem espaços nas pontas', async () => {
      await abrir();
      comprovanteService.listar.mockResolvedValue(resposta([]));

      await fireEvent.changeText(screen.getByLabelText('Buscar comprovantes'), '  padaria ');
      expect(comprovanteService.listar).toHaveBeenCalledTimes(1);

      await act(async () => { jest.advanceTimersByTime(450); });

      await waitFor(() => expect(comprovanteService.listar).toHaveBeenLastCalledWith({ pagina: 1, limite: 20, busca: 'padaria' }));
    });

    test('sem resultado: "Nenhum comprovante encontrado" e "Limpar filtros" volta à lista completa', async () => {
      await abrir();
      comprovanteService.listar.mockResolvedValue(resposta([]));
      await fireEvent.changeText(screen.getByLabelText('Buscar comprovantes'), 'xyz');
      await act(async () => { jest.advanceTimersByTime(450); });

      expect(await screen.findByText('Nenhum comprovante encontrado')).toBeTruthy();

      comprovanteService.listar.mockResolvedValue(resposta(ITENS));
      await fireEvent.press(screen.getByRole('button', { name: 'Limpar filtros' }));
      await act(async () => { jest.advanceTimersByTime(450); });

      expect(await screen.findByText('Restaurante São Jorge')).toBeTruthy();
      expect(screen.getByLabelText('Buscar comprovantes').props.value).toBe('');
      expect(screen.getByRole('button', { name: 'Todos' }).props.accessibilityState.selected).toBe(true);
    });
  });

  describe('lista vazia e botão da câmera', () => {
    test('sem comprovantes: explica o que fazer e "Adicionar comprovante" abre a câmera', async () => {
      comprovanteService.listar.mockResolvedValue(resposta([]));
      comprovanteService.resumo.mockResolvedValue(resposta({ mes: '2026-11', total: 0, quantidade: 0, porCategoria: [] }));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<Comprovantes />);

      expect(await screen.findByText('Você ainda não tem comprovantes')).toBeTruthy();
      expect(screen.getByText('Fotografe um recibo e a IA preenche os dados para você.')).toBeTruthy();

      // com a lista vazia há dois botões com esse nome: o da lista (texto) e o flutuante (câmera)
      const botoes = screen.getAllByRole('button', { name: 'Adicionar comprovante' });
      expect(botoes).toHaveLength(2);
      await fireEvent.press(botoes.find((botao) => !botao.props.accessibilityHint));
      expect(router.push).toHaveBeenCalledWith('/captura');
    });

    test('o botão flutuante da câmera abre a câmera', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: 'Adicionar comprovante', description: 'Abre a câmera para fotografar um comprovante' }));

      expect(router.push).toHaveBeenCalledWith('/captura');
    });
  });
});
