import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import DetalheComprovante from '../../app/comprovante/[id]';
import { AvisoProvider } from '../../src/context/AvisoContext';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ token: 'token-de-teste' }),
}));

jest.mock('expo-image', () => {
  const { View: Vista } = require('react-native');
  const React = require('react');
  return {
    Image: (props) => React.createElement(Vista, { testID: 'expo-image', ...props }),
  };
});

jest.mock('../../src/services/comprovanteService', () => ({
  comprovanteService: {
    detalhar: jest.fn(),
    atualizar: jest.fn(),
    remover: jest.fn(),
    imagem: jest.fn((id) => `http://api.local/api/comprovantes/${id}/imagem`),
  },
}));

jest.mock('../../src/services/categoriaService', () => ({
  categoriaService: { listar: jest.fn() },
}));

jest.mock('@react-native-community/datetimepicker', () => {
  const { View: Vista } = require('react-native');
  const React = require('react');
  return {
    __esModule: true,
    default: (props) => React.createElement(Vista, { testID: 'roda-de-data', ...props }),
    DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
  };
});

const CATEGORIAS = [
  { id: 'c1', nome: 'Alimentação' },
  { id: 'c2', nome: 'Transporte' },
];

const COMPROVANTE = {
  id: 'comp-1',
  estabelecimento: 'Restaurante Sabor & Arte',
  data: '2026-11-15',
  valor: 87.5,
  categoriaId: 'c1',
  observacoes: 'Almoço de equipe com cliente.',
};

const respostaComprovante = (comprovante) => ({ data: { status: 'sucesso', data: comprovante } });

async function abrir(comprovante = COMPROVANTE) {
  comprovanteService.detalhar.mockResolvedValue(respostaComprovante(comprovante));
  categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
  await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);
  await screen.findByText(comprovante.estabelecimento);
}

describe('Tela de Detalhe do Comprovante', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useLocalSearchParams.mockReturnValue({ id: 'comp-1' });
    comprovanteService.atualizar.mockResolvedValue(respostaComprovante(COMPROVANTE));
    comprovanteService.remover.mockResolvedValue({ status: 204 });
  });

  test('busca e exibe foto com token, estabelecimento, valor, data, categoria e observações', async () => {
    await abrir();

    expect(comprovanteService.detalhar).toHaveBeenCalledWith('comp-1');
    expect(screen.getByText('Restaurante Sabor & Arte')).toBeTruthy();
    expect(screen.getByText('R$\u00a087,50')).toBeTruthy();
    expect(screen.getByText('15 Nov 2026')).toBeTruthy();
    expect(screen.getByText('Alimentação')).toBeTruthy();
    expect(screen.getByText('Almoço de equipe com cliente.')).toBeTruthy();

    const imagem = screen.getByLabelText('Foto do comprovante');
    expect(imagem.props.source).toEqual({
      uri: 'http://api.local/api/comprovantes/comp-1/imagem',
      headers: { Authorization: 'Bearer token-de-teste' },
    });
  });

  test('tocar na foto abre o visualizador em tela cheia', async () => {
    await abrir();

    await fireEvent.press(screen.getByRole('button', { name: 'Ampliar foto do comprovante' }));
    expect(screen.getByRole('button', { name: 'Fechar imagem' })).toBeTruthy();
  });

  test('404 ao abrir: avisa "Comprovante não encontrado" com o aviso do app e volta para a lista', async () => {
    comprovanteService.detalhar.mockRejectedValue({ response: { status: 404 } });
    categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });

    await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);

    expect(await screen.findByText('Comprovante não encontrado')).toBeTruthy();
    expect(router.replace).toHaveBeenCalledWith('/');
  });

  test('erro de conexão mostra mensagem e permite tentar novamente', async () => {
    comprovanteService.detalhar.mockRejectedValueOnce(new Error('Network Error'));
    categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });

    await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);

    const tentarNovamente = await screen.findByText('Tentar de novo');
    comprovanteService.detalhar.mockResolvedValueOnce(respostaComprovante(COMPROVANTE));
    await fireEvent.press(tentarNovamente);

    await screen.findByText('Restaurante Sabor & Arte');
  });

  test('editar usa FormComprovante, envia PATCH e atualiza a tela', async () => {
    const atualizado = { ...COMPROVANTE, estabelecimento: 'Padaria Central' };
    comprovanteService.atualizar.mockResolvedValueOnce(respostaComprovante(atualizado));

    await abrir();

    await fireEvent.press(screen.getByRole('button', { name: 'Editar' }));
    await screen.findByText('Editar Comprovante');

    const campoEstab = screen.getByDisplayValue('Restaurante Sabor & Arte');
    await fireEvent.changeText(campoEstab, 'Padaria Central');
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => {
      expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', {
        estabelecimento: 'Padaria Central',
      });
    });

    await screen.findByText('Padaria Central');
    expect(screen.getByText('Comprovante atualizado')).toBeTruthy();
  });

  test('excluir pede confirmação, envia DELETE e volta para a lista', async () => {
    await abrir();

    await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
    await screen.findByText('Excluir este comprovante?');
    expect(screen.getByText('Esta ação não poderá ser desfeita.')).toBeTruthy();

    const botoesExcluir = screen.getAllByRole('button', { name: 'Excluir' });
    await fireEvent.press(botoesExcluir[botoesExcluir.length - 1]);

    await waitFor(() => {
      expect(comprovanteService.remover).toHaveBeenCalledWith('comp-1');
      expect(router.replace).toHaveBeenCalledWith('/');
    });
  });

  describe('data e dados que faltam', () => {
    test.each([
      ['2026-02-03', '3 Fev 2026'],
      ['2026-09-15', '15 Set 2026'],
      ['2026-12-31', '31 Dez 2026'],
      ['2026-11-15', '15 Nov 2026'],
    ])('a data %s aparece com o mês em português: %s', async (data, esperado) => {
      await abrir({ ...COMPROVANTE, data });

      expect(screen.getByText(esperado)).toBeTruthy();
    });

    test('sem data, estabelecimento, valor e observações: mostra "Não identificada/o" e esconde Observações', async () => {
      comprovanteService.detalhar.mockResolvedValue(respostaComprovante({
        ...COMPROVANTE, estabelecimento: null, data: null, valor: null, observacoes: null,
      }));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);
      await screen.findByText('Alimentação');

      expect(screen.getByText('Não identificada')).toBeTruthy();
      expect(screen.getAllByText('Não identificado')).toHaveLength(2);
      expect(screen.queryByText('Observações')).toBeNull();
    });

    test('categoria que não está na lista do usuário aparece como "Sem categoria"', async () => {
      await abrir({ ...COMPROVANTE, categoriaId: 'de-outro' });

      expect(screen.getByText('Sem categoria')).toBeTruthy();
    });
  });

  describe('botões Editar e Excluir', () => {
    test('são os botões do app, com a altura de 58 do Figma', async () => {
      await abrir();

      ['Editar', 'Excluir'].forEach((nome) => {
        const estilo = [].concat(screen.getByRole('button', { name: nome }).props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});
        expect(estilo.minHeight).toBe(58);
      });
    });
  });

  describe('excluir', () => {
    async function abrirConfirmacao() {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));
      await screen.findByText('Excluir este comprovante?');
    }

    const confirmar = () => screen.getAllByRole('button', { name: 'Excluir' }).at(-1);

    test('Cancelar fecha a confirmação sem apagar', async () => {
      await abrirConfirmacao();

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByText('Excluir este comprovante?')).toBeNull();
      expect(comprovanteService.remover).not.toHaveBeenCalled();
    });

    test('mostra "Comprovante excluído" ao apagar', async () => {
      await abrirConfirmacao();

      await fireEvent.press(confirmar());

      expect(await screen.findByText('Comprovante excluído')).toBeTruthy();
    });

    test('falha ao apagar: fecha a confirmação, mostra o erro e fica na tela', async () => {
      comprovanteService.remover.mockRejectedValueOnce({ response: { status: 500 } });
      await abrirConfirmacao();

      await fireEvent.press(confirmar());

      expect(await screen.findByText('Serviço indisponível no momento. Tente novamente em instantes.')).toBeTruthy();
      expect(screen.queryByText('Excluir este comprovante?')).toBeNull();
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('404 ao apagar: aviso de não encontrado e volta para a lista', async () => {
      comprovanteService.remover.mockRejectedValueOnce({ response: { status: 404 } });
      await abrirConfirmacao();

      await fireEvent.press(confirmar());

      expect(await screen.findByText('Comprovante não encontrado')).toBeTruthy();
      expect(router.replace).toHaveBeenCalledWith('/');
    });

    test('toque duplo em confirmar apaga uma vez só', async () => {
      let terminar;
      comprovanteService.remover.mockReturnValue(new Promise((resolver) => { terminar = resolver; }));
      await abrirConfirmacao();

      await fireEvent.press(confirmar());
      await fireEvent.press(confirmar());

      expect(comprovanteService.remover).toHaveBeenCalledTimes(1);
      terminar({ status: 204 });
      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    });
  });
});
