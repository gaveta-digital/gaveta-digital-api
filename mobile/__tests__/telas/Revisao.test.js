import { BackHandler, ScrollView } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Revisao from '../../app/revisao/[id]';
import { AvisoProvider } from '../../src/context/AvisoContext';
import { categoriaService } from '../../src/services/categoriaService';
import { comprovanteService } from '../../src/services/comprovanteService';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
  Stack: { Screen: jest.fn(() => null) },
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ token: 'token-de-teste' }),
}));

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
  { id: 'c3', nome: 'Outros' },
];

const LIDO = {
  id: 'comp-1',
  estabelecimento: 'Restaurante São Jorge',
  data: '2026-11-14',
  valor: 134.9,
  categoriaId: 'c1',
  observacoes: null,
};
const NAO_LIDO = { ...LIDO, estabelecimento: null, data: null, valor: null, categoriaId: 'c3' };

const respostaComprovante = (comprovante) => ({ data: { status: 'sucesso', data: comprovante } });
const erroDaApi = (status, erro) => ({ response: { status, data: erro ? { erro } : {} } });
const erroDeRede = () => new Error('Network Error');

// Promessa que só termina quando o teste manda.
function promessaPendente() {
  let resolver;
  let rejeitar;
  const promessa = new Promise((res, rej) => { resolver = res; rejeitar = rej; });
  return { promessa, resolver, rejeitar };
}

async function abrir(comprovante = LIDO) {
  comprovanteService.detalhar.mockResolvedValue(respostaComprovante(comprovante));
  categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
  await render(<AvisoProvider><Revisao /></AvisoProvider>);
  await screen.findByRole('button', { name: 'Salvar no Histórico' });
}

describe('Tela de Revisão', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    useLocalSearchParams.mockReturnValue({ id: 'comp-1' });
    comprovanteService.atualizar.mockResolvedValue({ data: {} });
    comprovanteService.remover.mockResolvedValue({ status: 204 });
  });

  describe('carregamento', () => {
    test('busca o comprovante e as categorias do usuário pelo id da rota', async () => {
      await abrir();

      expect(comprovanteService.detalhar).toHaveBeenCalledWith('comp-1');
      expect(categoriaService.listar).toHaveBeenCalledTimes(1);
    });

    test('enquanto carrega, mostra o cabeçalho e o indicador, sem formulário', async () => {
      const pendente = promessaPendente();
      comprovanteService.detalhar.mockReturnValue(pendente.promessa);
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><Revisao /></AvisoProvider>);

      expect(screen.getByText('Revisão do Recibo')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Salvar no Histórico' })).toBeNull();
    });

    test('o id da rota pode vir como lista (usa o primeiro)', async () => {
      useLocalSearchParams.mockReturnValue({ id: ['comp-9', 'outro'] });
      await abrir();

      expect(comprovanteService.detalhar).toHaveBeenCalledWith('comp-9');
    });

    test('sem conexão: mostra a mensagem e "Tentar de novo", que carrega de novo', async () => {
      comprovanteService.detalhar.mockRejectedValueOnce(erroDeRede());
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><Revisao /></AvisoProvider>);

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();

      comprovanteService.detalhar.mockResolvedValue(respostaComprovante(LIDO));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));

      expect(await screen.findByRole('button', { name: 'Salvar no Histórico' })).toBeTruthy();
      expect(screen.getByDisplayValue('Restaurante São Jorge')).toBeTruthy();
    });

    test('comprovante que não existe: mostra a mensagem da API', async () => {
      comprovanteService.detalhar.mockRejectedValue(erroDaApi(404, 'Comprovante não encontrado.'));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><Revisao /></AvisoProvider>);

      expect(await screen.findByText('Comprovante não encontrado.')).toBeTruthy();
    });

    test('resposta fora do formato: "Recebemos uma resposta inválida do servidor."', async () => {
      comprovanteService.detalhar.mockResolvedValue({ data: { data: { sem: 'id' } } });
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><Revisao /></AvisoProvider>);

      expect(await screen.findByText('Recebemos uma resposta inválida do servidor.')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Salvar no Histórico' })).toBeNull();
    });

    test('categorias fora do formato também são tratadas como resposta inválida', async () => {
      comprovanteService.detalhar.mockResolvedValue(respostaComprovante(LIDO));
      categoriaService.listar.mockResolvedValue({ data: { nao: 'e lista' } });
      await render(<AvisoProvider><Revisao /></AvisoProvider>);

      expect(await screen.findByText('Recebemos uma resposta inválida do servidor.')).toBeTruthy();
    });

    test('o gesto de voltar do iOS fica desligado nesta tela', async () => {
      await abrir();

      expect(Stack.Screen).toHaveBeenCalledWith(
        expect.objectContaining({ options: { gestureEnabled: false } }),
        undefined
      );
    });
  });

  describe('o que a tela mostra', () => {
    test('cabeçalho, selo "Dados extraídos via IA" e os dados lidos', async () => {
      await abrir();

      expect(screen.getByText('Revisão do Recibo')).toBeTruthy();
      expect(screen.getByText('Confirme os dados extraídos')).toBeTruthy();
      expect(screen.getByText('Dados extraídos via IA')).toBeTruthy();
      expect(screen.getByDisplayValue('Restaurante São Jorge')).toBeTruthy();
      expect(screen.getByText('14/11/2026')).toBeTruthy();
      expect(screen.getByDisplayValue('134,90')).toBeTruthy();
      expect(screen.getByText('Alimentação')).toBeTruthy();
    });

    test('não mostra porcentagem de confiança', async () => {
      await abrir();

      expect(screen.queryByText(/%/)).toBeNull();
      expect(screen.queryByText(/confian/i)).toBeNull();
    });

    test('a foto é pedida à API com o token do usuário', async () => {
      await abrir();

      const foto = screen.getByLabelText('Foto do comprovante');
      // o expo-image entrega a fonte como lista
      expect([].concat(foto.props.source)).toEqual([{
        uri: 'http://api.local/api/comprovantes/comp-1/imagem',
        headers: { Authorization: 'Bearer token-de-teste' },
      }]);
    });

    test('se a foto não carregar, avisa e o selo continua', async () => {
      await abrir();

      await act(async () => { screen.getByLabelText('Foto do comprovante').props.onError({ nativeEvent: { error: 'falhou' } }); });

      expect(screen.getByText('Foto indisponível')).toBeTruthy();
      expect(screen.getByText('Dados extraídos via IA')).toBeTruthy();
    });

    test('campos que a IA não leu aparecem vazios e com destaque', async () => {
      await abrir(NAO_LIDO);

      expect(screen.getByLabelText('Estabelecimento').props.value).toBe('');
      expect(screen.getByText('dd/mm/aaaa')).toBeTruthy();
      expect(screen.getByLabelText('Valor (R$)').props.value).toBe('');
      expect(screen.getByText('A IA não leu este campo. Complete se quiser.')).toBeTruthy();
      expect(screen.getAllByText('Não identificado')).toHaveLength(2);
    });
  });

  describe('foto e selo da IA', () => {
    test('tocar na foto abre em tela cheia e fechar volta para a revisão', async () => {
      await abrir();
      expect(screen.queryByLabelText('Imagem do comprovante em tela cheia')).toBeNull();

      await fireEvent.press(screen.getByRole('button', { name: 'Ampliar foto do comprovante' }));
      expect(await screen.findByLabelText('Imagem do comprovante em tela cheia')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: 'Fechar imagem' }));
      await waitFor(() => expect(screen.queryByLabelText('Imagem do comprovante em tela cheia')).toBeNull());
    });

    test('a foto ampliada também é pedida com o token do usuário', async () => {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Ampliar foto do comprovante' }));

      const ampliada = await screen.findByLabelText('Imagem do comprovante em tela cheia');

      expect([].concat(ampliada.props.source)).toEqual([{
        uri: 'http://api.local/api/comprovantes/comp-1/imagem',
        headers: { Authorization: 'Bearer token-de-teste' },
      }]);
    });

    test('a foto tem 190 px de altura e cantos de 20, como no Figma', async () => {
      await abrir();

      expect(screen.getByRole('button', { name: 'Ampliar foto do comprovante' })).toHaveStyle({ height: 190, borderRadius: 20 });
    });

    test('a IA leu tudo: selo verde "Dados extraídos via IA"', async () => {
      await abrir(LIDO);

      expect(screen.getByLabelText('Dados extraídos via IA')).toBeTruthy();
      expect(screen.queryByText('A IA não leu tudo')).toBeNull();
    });

    test.each([
      ['nada', NAO_LIDO],
      ['só o valor', { ...LIDO, valor: null }],
      ['só a data', { ...LIDO, data: null }],
      ['só o estabelecimento', { ...LIDO, estabelecimento: null }],
    ])('a IA não leu %s: selo "A IA não leu tudo", sem dizer que extraiu', async (_descricao, comprovante) => {
      await abrir(comprovante);

      expect(screen.getByLabelText('A IA não leu tudo')).toBeTruthy();
      expect(screen.queryByText('Dados extraídos via IA')).toBeNull();
    });

    test('preencher o campo que faltava não muda o selo (a IA continua sem ter lido)', async () => {
      await abrir({ ...LIDO, valor: null });

      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '10,00');

      expect(screen.getByLabelText('A IA não leu tudo')).toBeTruthy();
    });

    test('o selo não rouba o toque da foto', async () => {
      await abrir(NAO_LIDO);

      expect(screen.getByLabelText('A IA não leu tudo').props.pointerEvents).toBe('none');
    });
  });

  describe('rolar até o erro', () => {
    // Monta as medidas da rolagem: tela de 700 px de altura, rolada até y = 900, com o card
    // dos dados em y = 100 (altura 300) e o das observações em y = 500 (altura 200).
    async function prepararRolagem() {
      await abrir();
      const rolagem = screen.getByTestId('rolagem-da-revisao');
      const aoRolar = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
      await fireEvent(rolagem, 'layout', { nativeEvent: { layout: { height: 700 } } });
      await fireEvent.scroll(rolagem, { nativeEvent: { contentOffset: { y: 900 } } });
      await fireEvent(screen.getByTestId('bloco-dados'), 'layout', { nativeEvent: { layout: { y: 100, height: 300 } } });
      await fireEvent(screen.getByTestId('bloco-observacoes'), 'layout', { nativeEvent: { layout: { y: 500, height: 200 } } });
      return aoRolar;
    }

    test('salvar com erro no valor rola até o card dos dados', async () => {
      const aoRolar = await prepararRolagem();

      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(aoRolar).toHaveBeenCalledWith({ y: 88, animated: true }));
    });

    test('erro só nas observações rola até o card das observações', async () => {
      const aoRolar = await prepararRolagem();

      await fireEvent.changeText(screen.getByLabelText('Observações (opcional)'), 'a'.repeat(501));
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(aoRolar).toHaveBeenCalledWith({ y: 488, animated: true }));
    });

    test('com erros nos dois cards, rola até o mais acima (os dados, não as observações)', async () => {
      const aoRolar = await prepararRolagem();

      await fireEvent.changeText(screen.getByLabelText('Observações (opcional)'), 'a'.repeat(501));
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(aoRolar).toHaveBeenCalledWith({ y: 88, animated: true }));
      expect(aoRolar).toHaveBeenCalledTimes(1);
    });

    test('sem erro, a tela não rola', async () => {
      const aoRolar = await prepararRolagem();

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));
      await waitFor(() => expect(router.replace).toHaveBeenCalled());

      expect(aoRolar).not.toHaveBeenCalled();
    });

    test('cada nova tentativa com erro rola de novo', async () => {
      const aoRolar = await prepararRolagem();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));
      await waitFor(() => expect(aoRolar).toHaveBeenCalledTimes(1));
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(aoRolar).toHaveBeenCalledTimes(2));
    });
  });

  describe('teclado', () => {
    test('a rolagem acompanha o campo em uso e arrastar a tela não fecha o teclado', async () => {
      await abrir();

      const rolagem = screen.getByTestId('rolagem-da-revisao');
      expect(rolagem.props.automaticallyAdjustKeyboardInsets).toBeFalsy();
      expect(typeof rolagem.props.onScroll).toBe('function');
      expect(rolagem.props.keyboardDismissMode).toBe('none');
      expect(rolagem.props.keyboardShouldPersistTaps).toBe('handled');
    });
  });

  describe('Salvar no Histórico', () => {
    test('sem nenhuma correção, não envia nada: só confirma, avisa e volta para a lista', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
      expect(comprovanteService.atualizar).not.toHaveBeenCalled();
      expect(screen.getByText('Comprovante salvo')).toBeTruthy();
    });

    test('envia só os campos corrigidos, no formato da API', async () => {
      await abrir();

      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), '  Padaria Central  ');
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '150,50');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
      expect(comprovanteService.atualizar).toHaveBeenCalledTimes(1);
      expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', {
        estabelecimento: 'Padaria Central',
        valor: 150.5,
      });
      expect(screen.getByText('Comprovante salvo')).toBeTruthy();
    });

    test('completa o que a IA não leu', async () => {
      await abrir(NAO_LIDO);

      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'Padaria');
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '8,5');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(comprovanteService.atualizar).toHaveBeenCalled());
      expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', { estabelecimento: 'Padaria', valor: 8.5 });
    });

    test('trocar a categoria envia só o categoriaId', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Transporte' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(comprovanteService.atualizar).toHaveBeenCalled());
      expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', { categoriaId: 'c2' });
    });

    test('valor inválido: não envia, mostra o erro no campo e um aviso no topo do botão', async () => {
      await abrir();

      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      expect(screen.getByText('O valor deve ser maior que zero.')).toBeTruthy();
      expect(screen.getByText('Corrija os campos destacados em vermelho.')).toBeTruthy();
      expect(comprovanteService.atualizar).not.toHaveBeenCalled();
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('o aviso geral some sozinho quando todos os campos ficam certos, sem tocar em Salvar', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));
      expect(screen.getByText('Corrija os campos destacados em vermelho.')).toBeTruthy();

      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '1.200');

      expect(screen.queryByText('Corrija os campos destacados em vermelho.')).toBeNull();
      expect(screen.queryByText('O valor deve ser maior que zero.')).toBeNull();
    });

    test('o aviso geral não aparece antes da primeira tentativa de salvar', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');

      expect(screen.queryByText('Corrija os campos destacados em vermelho.')).toBeNull();
    });

    test('valor grande digitado com ponto de milhar é aceito e enviado como número', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '1.200');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', { valor: 1200 }));
    });

    test('depois de corrigir o campo, o erro some e o envio passa', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '0');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');
      expect(screen.queryByText('O valor deve ser maior que zero.')).toBeNull();

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', { valor: 20 }));
      expect(screen.queryByText('Corrija os campos destacados em vermelho.')).toBeNull();
    });

    test('enquanto envia, o botão mostra carregamento, os campos travam e o Descartar fica desabilitado', async () => {
      const pendente = promessaPendente();
      comprovanteService.atualizar.mockReturnValue(pendente.promessa);
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await waitFor(() => expect(screen.getByRole('button', { name: 'Salvar no Histórico' }).props.accessibilityState).toMatchObject({ busy: true, disabled: true }));
      expect(screen.getByRole('button', { name: 'Descartar' }).props.accessibilityState.disabled).toBe(true);
      expect(screen.getByLabelText('Valor (R$)').props.editable).toBe(false);

      await act(async () => { pendente.resolver({ data: {} }); });
      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    });

    test('toque duplo em Salvar envia uma vez só', async () => {
      const pendente = promessaPendente();
      comprovanteService.atualizar.mockReturnValue(pendente.promessa);
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      const botao = screen.getByRole('button', { name: 'Salvar no Histórico' });
      await fireEvent.press(botao);
      await fireEvent.press(botao);
      await fireEvent.press(botao);

      expect(comprovanteService.atualizar).toHaveBeenCalledTimes(1);
      await act(async () => { pendente.resolver({ data: {} }); });
    });

    test('sem conexão ao salvar: avisa, continua na tela com as correções e libera o botão', async () => {
      comprovanteService.atualizar.mockRejectedValueOnce(erroDeRede());
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
      expect(router.replace).not.toHaveBeenCalled();
      expect(screen.getByDisplayValue('20')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Salvar no Histórico' }).props.accessibilityState.disabled).toBe(false);

      // tentar de novo funciona
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));
      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
      expect(comprovanteService.atualizar).toHaveBeenCalledTimes(2);
    });

    test('400 da API sobre um campo: a mensagem aparece junto do campo', async () => {
      comprovanteService.atualizar.mockRejectedValueOnce(erroDaApi(400, 'O valor deve ser um número positivo.'));
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      expect(await screen.findByText('O valor deve ser um número positivo.')).toBeTruthy();
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('400 sobre a categoria (de outro usuário, por exemplo): mensagem junto do campo', async () => {
      comprovanteService.atualizar.mockRejectedValueOnce(erroDaApi(400, 'A categoria informada não existe ou não pertence ao usuário.'));
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Categoria: Alimentação' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Transporte' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      expect(await screen.findByText('A categoria informada não existe ou não pertence ao usuário.')).toBeTruthy();
    });

    test('400 sem campo conhecido: mensagem no topo dos botões', async () => {
      comprovanteService.atualizar.mockRejectedValueOnce(erroDaApi(400, 'Informe ao menos um campo.'));
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      expect(await screen.findByText('Informe ao menos um campo.')).toBeTruthy();
    });

    test('500: "Serviço indisponível no momento. Tente novamente em instantes."', async () => {
      comprovanteService.atualizar.mockRejectedValueOnce(erroDaApi(500));
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      expect(await screen.findByText('Serviço indisponível no momento. Tente novamente em instantes.')).toBeTruthy();
    });
  });

  describe('Descartar', () => {
    test('pede confirmação antes de apagar', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      expect(screen.getByText('Descartar este comprovante?')).toBeTruthy();
      expect(comprovanteService.remover).not.toHaveBeenCalled();
    });

    test('Cancelar fecha a confirmação e não apaga nada', async () => {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByText('Descartar este comprovante?')).toBeNull();
      expect(comprovanteService.remover).not.toHaveBeenCalled();
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('confirmar apaga o comprovante, avisa e volta para a lista', async () => {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      await fireEvent.press(screen.getAllByRole('button', { name: 'Descartar' }).at(-1));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
      expect(comprovanteService.remover).toHaveBeenCalledWith('comp-1');
      expect(screen.getByText('Comprovante descartado')).toBeTruthy();
    });

    test('toque duplo em confirmar apaga uma vez só', async () => {
      const pendente = promessaPendente();
      comprovanteService.remover.mockReturnValue(pendente.promessa);
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      const confirmar = screen.getAllByRole('button', { name: 'Descartar' }).at(-1);
      await fireEvent.press(confirmar);
      await fireEvent.press(confirmar);

      expect(comprovanteService.remover).toHaveBeenCalledTimes(1);
      await act(async () => { pendente.resolver({ status: 204 }); });
    });

    test('falha ao apagar: fecha a confirmação, mostra o erro e continua na tela', async () => {
      comprovanteService.remover.mockRejectedValueOnce(erroDeRede());
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      await fireEvent.press(screen.getAllByRole('button', { name: 'Descartar' }).at(-1));

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
      expect(screen.queryByText('Descartar este comprovante?')).toBeNull();
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('500 ao apagar: mostra a mensagem de serviço indisponível', async () => {
      comprovanteService.remover.mockRejectedValueOnce(erroDaApi(500, 'Não foi possível concluir a exclusão do comprovante. Tente novamente.'));
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      await fireEvent.press(screen.getAllByRole('button', { name: 'Descartar' }).at(-1));

      expect(await screen.findByText('Não foi possível concluir a exclusão do comprovante. Tente novamente.')).toBeTruthy();
    });

    test('comprovante que já não existe (404): conta como descartado e volta para a lista', async () => {
      comprovanteService.remover.mockRejectedValueOnce(erroDaApi(404, 'Comprovante não encontrado.'));
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }));

      await fireEvent.press(screen.getAllByRole('button', { name: 'Descartar' }).at(-1));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
      expect(screen.getByText('Comprovante descartado')).toBeTruthy();
    });
  });

  describe('voltar', () => {
    test('a seta, sem correções, volta direto para a lista', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

      expect(router.replace).toHaveBeenCalledWith('/');
      expect(screen.queryByText('Sair sem salvar?')).toBeNull();
      expect(comprovanteService.remover).not.toHaveBeenCalled();
    });

    test('a seta, com correções, pede confirmação e explica que o comprovante fica no histórico', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

      expect(screen.getByText('Sair sem salvar?')).toBeTruthy();
      expect(screen.getByText(/continua no histórico/)).toBeTruthy();
      expect(router.replace).not.toHaveBeenCalled();
    });

    test('"Cancelar" na confirmação continua na tela, com as correções', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');
      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByText('Sair sem salvar?')).toBeNull();
      expect(screen.getByDisplayValue('20')).toBeTruthy();
    });

    test('"Sair" na confirmação volta para a lista sem enviar nem apagar nada', async () => {
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');
      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));

      expect(router.replace).toHaveBeenCalledWith('/');
      expect(comprovanteService.atualizar).not.toHaveBeenCalled();
      expect(comprovanteService.remover).not.toHaveBeenCalled();
    });

    test('o botão voltar do Android segue a mesma regra e não fecha a tela sozinho', async () => {
      const inscricao = { remove: jest.fn() };
      const espiao = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue(inscricao);
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');

      const aoVoltar = espiao.mock.calls.at(-1)[1];
      let tratado;
      await act(async () => { tratado = aoVoltar(); });

      expect(tratado).toBe(true);
      expect(screen.getByText('Sair sem salvar?')).toBeTruthy();
      espiao.mockRestore();
    });

    test('o botão voltar do Android, sem correções, volta para a lista', async () => {
      const espiao = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue({ remove: jest.fn() });
      await abrir();

      const aoVoltar = espiao.mock.calls.at(-1)[1];
      await act(async () => { aoVoltar(); });

      expect(router.replace).toHaveBeenCalledWith('/');
      espiao.mockRestore();
    });

    test('ao sair da tela, o ouvinte do botão voltar é removido', async () => {
      const inscricao = { remove: jest.fn() };
      const espiao = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue(inscricao);
      await abrir();

      await screen.unmount();

      expect(inscricao.remove).toHaveBeenCalled();
      espiao.mockRestore();
    });

    test('enquanto salva, voltar é ignorado', async () => {
      const pendente = promessaPendente();
      comprovanteService.atualizar.mockReturnValue(pendente.promessa);
      await abrir();
      await fireEvent.changeText(screen.getByLabelText('Valor (R$)'), '20');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar no Histórico' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

      expect(screen.queryByText('Sair sem salvar?')).toBeNull();
      expect(router.replace).not.toHaveBeenCalled();
      await act(async () => { pendente.resolver({ data: {} }); });
    });

    test('depois de salvar, voltar sem mexer em nada não pede confirmação (correções antigas já foram salvas)', async () => {
      await abrir();

      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));

      expect(screen.queryByText('Sair sem salvar?')).toBeNull();
    });
  });
});
