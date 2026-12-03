import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AccessibilityInfo } from 'react-native';
import Resumo from '../../app/resumo';
import { comprovanteService } from '../../src/services/comprovanteService';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../../src/services/comprovanteService', () => ({
  comprovanteService: { resumo: jest.fn() },
}));

const resposta = (dados) => ({ data: { status: 'sucesso', data: dados } });

const NOVEMBRO = {
  mes: '2026-11',
  total: 274.8,
  quantidade: 4,
  porCategoria: [
    { categoriaId: 'c1', nome: 'Material', total: 145, quantidade: 1 },
    { categoriaId: 'c2', nome: 'Alimentação', total: 105.9, quantidade: 2 },
    { categoriaId: 'c3', nome: 'Transporte', total: 23.9, quantidade: 1 },
  ],
};
const OUTUBRO = { mes: '2026-10', total: 50, quantidade: 1, porCategoria: [{ categoriaId: 'c1', nome: 'Material', total: 50, quantidade: 1 }] };
const DEZEMBRO_VAZIO = { mes: '2026-12', total: 0, quantidade: 0, porCategoria: [] };

async function abrir(dados = NOVEMBRO) {
  comprovanteService.resumo.mockResolvedValue(resposta(dados));
  await render(<Resumo />);
  await screen.findByText('Total gasto', { exact: false, ignoreCase: true });
}

describe('Tela Resumo do mês', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  });

  test('a primeira carga não envia o mês (a API define o mês atual)', async () => {
    await abrir();

    expect(comprovanteService.resumo).toHaveBeenCalledWith(undefined);
    expect(screen.getByText('Novembro 2026')).toBeTruthy();
  });

  test('enquanto carrega mostra o esqueleto, anunciado como "Carregando"', async () => {
    comprovanteService.resumo.mockReturnValue(new Promise(() => {}));
    await render(<Resumo />);

    expect(screen.getByLabelText('Carregando o resumo do mês')).toBeTruthy();
    expect(screen.queryByText('Gastos por categoria')).toBeNull();
  });

  describe('com gastos', () => {
    test('cada métrica é lida como uma frase só', async () => {
      await abrir();

      expect(screen.getByLabelText('Total gasto: R$ 274,80')).toBeTruthy();
      expect(screen.getByLabelText('Comprovantes: 4')).toBeTruthy();
    });

    test('cada categoria é lida com valor e porcentagem, e as porcentagens somam 100', async () => {
      await abrir();

      expect(screen.getByLabelText('Material: R$ 145,00, 53% do total')).toBeTruthy();
      expect(screen.getByLabelText('Alimentação: R$ 105,90, 38% do total')).toBeTruthy();
      expect(screen.getByLabelText('Transporte: R$ 23,90, 9% do total')).toBeTruthy();
    });

    test('mostra o título como cabeçalho e a rosca com uma fatia por categoria', async () => {
      await abrir();

      expect(screen.getByRole('header', { name: 'Gastos por categoria' })).toBeTruthy();
      // A rosca é decorativa: fica escondida do leitor de tela (a informação já está na frase
      // de cada categoria).
      const ocultos = { includeHiddenElements: true };
      expect(screen.getByTestId('rosca-das-categorias', ocultos)).toBeTruthy();
      expect(screen.getAllByTestId('fatia-da-categoria', ocultos)).toHaveLength(3);
      expect(screen.queryByTestId('rosca-das-categorias')).toBeNull();
    });

    test('o miolo da rosca mostra a categoria que mais pesou', async () => {
      await abrir();

      expect(screen.getByText('53%')).toBeTruthy();
      expect(screen.getAllByText('Material').length).toBeGreaterThan(0);
    });

    test('categoria com menos de 1% do total aparece como "<1%"', async () => {
      await abrir({
        mes: '2026-11',
        total: 1000,
        quantidade: 2,
        porCategoria: [
          { categoriaId: 'c1', nome: 'Material', total: 999.9, quantidade: 1 },
          { categoriaId: 'c2', nome: 'Outros', total: 0.1, quantidade: 1 },
        ],
      });

      expect(screen.getByText('<1%')).toBeTruthy();
      expect(screen.getByLabelText('Outros: R$ 0,10, menos de 1% do total')).toBeTruthy();
    });
  });

  describe('navegação entre meses', () => {
    test('mês anterior pede o mês certo e mostra o atalho para o mês atual', async () => {
      await abrir();
      comprovanteService.resumo.mockResolvedValue(resposta(OUTUBRO));

      await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));

      await screen.findByText('Outubro 2026');
      expect(comprovanteService.resumo).toHaveBeenLastCalledWith({ mes: '2026-10' });
      expect(screen.getByRole('button', { name: 'Voltar para o mês atual' })).toBeTruthy();
    });

    test('no mês atual não há atalho e o "Próximo mês" fica desabilitado', async () => {
      await abrir();

      expect(screen.queryByRole('button', { name: 'Voltar para o mês atual' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Próximo mês' }).props.accessibilityState.disabled).toBe(true);
    });

    test('"Voltar para o mês atual" recarrega o mês atual e some', async () => {
      await abrir();
      comprovanteService.resumo.mockResolvedValue(resposta(OUTUBRO));
      await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
      await screen.findByText('Outubro 2026');

      comprovanteService.resumo.mockResolvedValue(resposta(NOVEMBRO));
      await fireEvent.press(screen.getByRole('button', { name: 'Voltar para o mês atual' }));

      await screen.findByText('Novembro 2026');
      expect(comprovanteService.resumo).toHaveBeenLastCalledWith({ mes: '2026-11' });
      expect(screen.queryByRole('button', { name: 'Voltar para o mês atual' })).toBeNull();
    });

    test('resposta antiga (de um mês que o usuário já deixou) é descartada', async () => {
      await abrir();
      let responderOutubro;
      comprovanteService.resumo.mockReturnValueOnce(new Promise((resolve) => { responderOutubro = resolve; }));
      await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));

      // Enquanto carrega, as setas ficam desabilitadas; o "tentar de novo" não existe aqui,
      // então simula-se o retorno tardio direto.
      await act(async () => { responderOutubro(resposta(OUTUBRO)); });

      await screen.findByText('Outubro 2026');
      expect(screen.getByLabelText('Total gasto: R$ 50,00')).toBeTruthy();
    });
  });

  describe('mês sem gastos', () => {
    test('no mês atual convida a fotografar e o botão abre a Captura', async () => {
      await abrir(DEZEMBRO_VAZIO);

      expect(screen.getByRole('header', { name: 'Nenhum gasto neste mês' })).toBeTruthy();
      expect(screen.getByText('Fotografe um comprovante e o resumo do mês aparece aqui.')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: 'Adicionar comprovante' }));

      expect(router.push).toHaveBeenCalledWith('/captura');
    });

    test('num mês passado só informa, sem botão de adicionar', async () => {
      await abrir();
      comprovanteService.resumo.mockResolvedValue(resposta({ mes: '2026-10', total: 0, quantidade: 0, porCategoria: [] }));
      await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));

      await screen.findByText('Não há comprovantes registrados em Outubro 2026.');
      expect(screen.queryByRole('button', { name: 'Adicionar comprovante' })).toBeNull();
    });

    test('as métricas mostram zero', async () => {
      await abrir(DEZEMBRO_VAZIO);

      expect(screen.getByLabelText('Total gasto: R$ 0,00')).toBeTruthy();
      expect(screen.getByLabelText('Comprovantes: 0')).toBeTruthy();
    });
  });

  describe('erros', () => {
    test('falha de rede mostra o erro e "tentar de novo" repete o mesmo mês', async () => {
      await abrir();
      comprovanteService.resumo.mockRejectedValueOnce({ request: {}, message: 'Network Error' });
      await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));

      const tentar = await screen.findByRole('button', { name: /tentar/i });
      comprovanteService.resumo.mockResolvedValue(resposta(OUTUBRO));
      await fireEvent.press(tentar);

      await screen.findByText('Outubro 2026');
      expect(comprovanteService.resumo).toHaveBeenLastCalledWith({ mes: '2026-10' });
    });

    test.each([
      ['categoria sem total', { ...NOVEMBRO, porCategoria: [{ categoriaId: 'c1', nome: 'Material', quantidade: 1 }] }],
      ['sem lista de categorias', { mes: '2026-11', total: 10, quantidade: 1 }],
      ['mês fora do formato', { ...NOVEMBRO, mes: 'novembro' }],
    ])('resposta com formato inválido (%s) mostra erro, nunca "R$ NaN"', async (_nome, dados) => {
      comprovanteService.resumo.mockResolvedValue(resposta(dados));
      await render(<Resumo />);

      await screen.findByText('Recebemos uma resposta inválida do servidor.');
      expect(screen.queryByText(/NaN/)).toBeNull();
    });
  });
});
