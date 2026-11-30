import { Alert } from 'react-native';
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

  test('404 exibe "Comprovante não encontrado" e volta para a lista', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    comprovanteService.detalhar.mockRejectedValue({ response: { status: 404 } });
    categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });

    await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        'Comprovante não encontrado',
        expect.any(String),
        expect.arrayContaining([expect.objectContaining({ text: 'OK' })]),
      );
    });

    const botoes = alertSpy.mock.calls[0][2];
    botoes[0].onPress();
    expect(router.replace).toHaveBeenCalledWith('/');
    alertSpy.mockRestore();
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
    await screen.findByText('Excluir comprovante?');

    const botoesExcluir = screen.getAllByRole('button', { name: 'Excluir' });
    await fireEvent.press(botoesExcluir[botoesExcluir.length - 1]);

    await waitFor(() => {
      expect(comprovanteService.remover).toHaveBeenCalledWith('comp-1');
      expect(router.replace).toHaveBeenCalledWith('/');
    });
  });
});
