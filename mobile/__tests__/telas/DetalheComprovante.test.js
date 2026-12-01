import { Keyboard } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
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
    expect(screen.getByLabelText('Valor: R$\u00a087,50')).toBeTruthy();
    expect(screen.getByText('87,50')).toBeTruthy();
    expect(screen.getByText('15 de novembro de 2026')).toBeTruthy();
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
      ['2026-02-03', '3 de fevereiro de 2026'],
      ['2026-09-15', '15 de setembro de 2026'],
      ['2026-12-31', '31 de dezembro de 2026'],
    ])('a data %s aparece por extenso, em português: %s', async (data, esperado) => {
      await abrir({ ...COMPROVANTE, data });

      expect(screen.getByText(esperado)).toBeTruthy();
    });

    test('comprovante completo não mostra a dica de dados faltando', async () => {
      await abrir();

      expect(screen.queryByText(/Alguns dados estão em branco/)).toBeNull();
    });

    test('sem data, estabelecimento, valor e observações: mostra o que falta e a dica para completar', async () => {
      comprovanteService.detalhar.mockResolvedValue(respostaComprovante({
        ...COMPROVANTE, estabelecimento: null, data: null, valor: null, observacoes: null,
      }));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);
      await screen.findByText('Alimentação');

      expect(screen.getByText('Estabelecimento não informado')).toBeTruthy();
      expect(screen.getByText('Valor não informado')).toBeTruthy();
      expect(screen.getByText('Não informada')).toBeTruthy();
      expect(screen.queryByText('Observações')).toBeNull();
      expect(screen.getByText('Alguns dados estão em branco. Toque em Editar para completar.')).toBeTruthy();
    });

    test('um só campo faltando já mostra a dica', async () => {
      await abrir({ ...COMPROVANTE, data: null });

      expect(screen.getByText('Não informada')).toBeTruthy();
      expect(screen.getByText(/Alguns dados estão em branco/)).toBeTruthy();
    });

    test('estabelecimento só com espaços conta como não identificado', async () => {
      comprovanteService.detalhar.mockResolvedValue(respostaComprovante({ ...COMPROVANTE, estabelecimento: '   ' }));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);

      expect(await screen.findByText('Estabelecimento não informado')).toBeTruthy();
    });

    test('categoria que não está na lista do usuário aparece como "Sem categoria"', async () => {
      await abrir({ ...COMPROVANTE, categoriaId: 'de-outro' });

      expect(screen.getByText('Sem categoria')).toBeTruthy();
    });

    test('valores grandes ficam legíveis, com separador de milhar', async () => {
      await abrir({ ...COMPROVANTE, valor: 1234567.5 });

      expect(screen.getByText('1.234.567,50')).toBeTruthy();
    });
  });

  describe('acessibilidade', () => {
    test('valor, data e categoria têm nome acessível completo, e o estabelecimento é um título', async () => {
      await abrir();

      expect(screen.getByLabelText('Valor: R$\u00a087,50')).toBeTruthy();
      expect(screen.getByLabelText('Data: 15 de novembro de 2026')).toBeTruthy();
      expect(screen.getByLabelText('Categoria: Alimentação')).toBeTruthy();
      expect(screen.getByLabelText('Observações: Almoço de equipe com cliente.')).toBeTruthy();
      expect(screen.getByRole('header', { name: 'Restaurante Sabor & Arte' })).toBeTruthy();
    });

    test('dado que falta é lido como "não identificado", não como vazio', async () => {
      await abrir({ ...COMPROVANTE, data: null });

      expect(screen.getByLabelText('Data: Não informada')).toBeTruthy();
    });

    test('a foto avisa que abre em tela cheia', async () => {
      await abrir();

      const foto = screen.getByRole('button', { name: 'Ampliar foto do comprovante' });
      expect(foto.props.accessibilityHint).toBe('Abre a foto em tela cheia');
      expect(screen.getByText('Ampliar')).toBeTruthy();
    });

    test('os textos de apoio têm contraste suficiente (#757575 ou mais escuro em fundo branco)', async () => {
      await abrir();

      const cor = [].concat(screen.getByText('Data').props.style).flat().reduce((a, b) => ({ ...a, ...b }), {}).color;
      expect(cor).toBe('#757575');
    });
  });

  describe('botões Editar e Excluir', () => {
    test('Excluir é vermelho sólido padrão do app, com texto branco, e Editar é azul', async () => {
      await abrir();
      const fundo = (nome) => [].concat(screen.getByRole('button', { name: nome }).props.style).flat().reduce((a, b) => ({ ...a, ...b }), {}).backgroundColor;

      expect(fundo('Excluir')).toBe('#D32F2F');
      expect(fundo('Editar')).toBe('#1A237E');
    });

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

  describe('edição do comprovante', () => {
    async function abrirEdicao(comprovante = COMPROVANTE) {
      await abrir(comprovante);
      await fireEvent.press(screen.getByRole('button', { name: 'Editar' }));
      await screen.findByText('Editar Comprovante');
    }

    const estiloDe = (nome) => [].concat(screen.getByRole('button', { name: nome }).props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});

    test('mostra o subtítulo e os botões Cancelar e Salvar alterações no rodapé', async () => {
      await abrirEdicao();

      expect(screen.getByText('Corrija os dados e salve')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeTruthy();
    });

    test('Cancelar é neutro (branco com borda cinza), não vermelho, e Salvar é verde', async () => {
      await abrirEdicao();

      expect(estiloDe('Cancelar').backgroundColor).toBe('#FFFFFF');
      expect(estiloDe('Cancelar').borderColor).toBe('#E0E0E0');
      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'Outro');
      expect(estiloDe('Salvar alterações').backgroundColor).toBe('#2E7D32');
    });

    test('Salvar desabilitado fica cinza, claramente inativo (não um verde apagado)', async () => {
      await abrirEdicao();

      expect(estiloDe('Salvar alterações').backgroundColor).toBe('#E0E0E0');
    });

    test('Salvar alterações começa desabilitado, com a dica de por quê, e habilita ao mudar algo', async () => {
      await abrirEdicao();

      const salvar = () => screen.getByRole('button', { name: 'Salvar alterações' });
      expect(salvar().props.accessibilityState.disabled).toBe(true);
      expect(salvar().props.accessibilityHint).toBe('Faça uma alteração para poder salvar');

      await fireEvent.changeText(screen.getByDisplayValue('Restaurante Sabor & Arte'), 'Padaria Central');

      expect(salvar().props.accessibilityState.disabled).toBe(false);
      expect(salvar().props.accessibilityHint).toBeUndefined();
    });

    test('voltar ao valor original desabilita o Salvar de novo', async () => {
      await abrirEdicao();
      const campo = () => screen.getByLabelText('Estabelecimento');

      await fireEvent.changeText(campo(), 'Outro');
      await fireEvent.changeText(campo(), 'Restaurante Sabor & Arte');

      expect(screen.getByRole('button', { name: 'Salvar alterações' }).props.accessibilityState.disabled).toBe(true);
    });

    test('Cancelar sem mudanças volta para o Detalhe na hora', async () => {
      await abrirEdicao();

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByText('Editar Comprovante')).toBeNull();
      expect(screen.getByText('Detalhe do Comprovante')).toBeTruthy();
    });

    test('Cancelar com mudanças pede confirmação; "Sair" descarta e "Cancelar" continua editando', async () => {
      await abrirEdicao();
      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'Outro');

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
      expect(screen.getByText('Sair sem salvar?')).toBeTruthy();

      await fireEvent.press(screen.getAllByRole('button', { name: 'Cancelar' }).at(-1));
      expect(screen.getByText('Editar Comprovante')).toBeTruthy();
      expect(screen.getByDisplayValue('Outro')).toBeTruthy();

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
      await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));
      expect(screen.queryByText('Editar Comprovante')).toBeNull();
      expect(comprovanteService.atualizar).not.toHaveBeenCalled();
    });

    test('o campo de valor tem a mesma fonte e o mesmo tamanho dos outros campos', async () => {
      await abrirEdicao();
      const estiloDoCampo = (rotulo) => [].concat(screen.getByLabelText(rotulo).props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});

      const valor = estiloDoCampo('Valor (R$)');
      const estabelecimento = estiloDoCampo('Estabelecimento');
      expect(valor.fontFamily).toBe(estabelecimento.fontFamily);
      expect(valor.fontSize).toBe(estabelecimento.fontSize);
      expect(valor.color).toBe(estabelecimento.color);
    });

    test('falha ao salvar: mostra o erro, continua editando e o botão volta a funcionar', async () => {
      comprovanteService.atualizar.mockRejectedValueOnce(new Error('Network Error'));
      await abrirEdicao();
      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'Outro');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar alterações' }));

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
      expect(screen.getByText('Editar Comprovante')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Salvar alterações' }).props.accessibilityState.disabled).toBe(false);
    });

    test('na edição, campo vazio NÃO é atribuído à IA: sem "A IA não leu" nem "Não identificado"', async () => {
      comprovanteService.detalhar.mockResolvedValue(respostaComprovante({ ...COMPROVANTE, estabelecimento: null, data: null, valor: null }));
      categoriaService.listar.mockResolvedValue({ data: CATEGORIAS });
      await render(<AvisoProvider><DetalheComprovante /></AvisoProvider>);
      await screen.findByText('Alimentação');
      await fireEvent.press(screen.getByRole('button', { name: 'Editar' }));
      await screen.findByText('Editar Comprovante');

      expect(screen.queryByText(/A IA não leu/)).toBeNull();
      expect(screen.queryByText('Não identificado')).toBeNull();
    });

    test('apagar o nome na edição não faz o app dizer que a IA não leu o campo', async () => {
      await abrirEdicao();

      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), '');

      expect(screen.queryByText(/A IA não leu/)).toBeNull();
      expect(screen.getByRole('button', { name: 'Salvar alterações' }).props.accessibilityState.disabled).toBe(false);
    });

    test('depois de salvar com o nome apagado, o Detalhe fala "não informado" e não culpa a IA', async () => {
      comprovanteService.atualizar.mockResolvedValueOnce(respostaComprovante({ ...COMPROVANTE, estabelecimento: null }));
      await abrirEdicao();
      await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), '');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar alterações' }));

      expect(await screen.findByText('Estabelecimento não informado')).toBeTruthy();
      expect(screen.queryByText(/IA/)).toBeNull();
      expect(comprovanteService.atualizar).toHaveBeenCalledWith('comp-1', { estabelecimento: null });
    });

    describe('teclado', () => {
      let mostrar;
      let esconder;

      beforeEach(() => {
        jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, funcao) => {
          if (/Show$/.test(evento)) mostrar = funcao;
          if (/Hide$/.test(evento)) esconder = funcao;
          return { remove: jest.fn() };
        });
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      test('a rolagem é controlada pelo hook (mede a rolagem) e não pelo ajuste automático do iOS', async () => {
        await abrirEdicao();
        const rolagem = screen.getByTestId('rolagem-da-edicao');

        expect(rolagem.props.automaticallyAdjustKeyboardInsets).toBeFalsy();
        expect(typeof rolagem.props.onScroll).toBe('function');
        expect(typeof rolagem.props.onLayout).toBe('function');
      });

      test('com o teclado aberto no iOS, abre espaço embaixo do conteúdo para rolar acima dele', async () => {
        await abrirEdicao();
        const espaco = () => [].concat(screen.getByTestId('rolagem-da-edicao').props.contentContainerStyle).flat().reduce((a, b) => ({ ...a, ...b }), {}).paddingBottom;
        expect(espaco()).toBe(24);

        await act(async () => { mostrar({ endCoordinates: { height: 336 } }); });
        expect(espaco()).toBe(24 + 336);

        await act(async () => { esconder(); });
        expect(espaco()).toBe(24);
      });

      test('arrastar a tela NÃO fecha o teclado: dá para rolar com ele aberto', async () => {
        await abrirEdicao();

        expect(screen.getByTestId('rolagem-da-edicao').props.keyboardDismissMode).toBe('none');
        expect(screen.getByTestId('rolagem-da-edicao').props.keyboardShouldPersistTaps).toBe('handled');
      });

      test('com o teclado aberto, os botões do rodapé somem; ao fechar, voltam', async () => {
        await abrirEdicao();
        expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeTruthy();

        await act(async () => { mostrar(); });
        expect(screen.queryByRole('button', { name: 'Salvar alterações' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();

        await act(async () => { esconder(); });
        expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeTruthy();
      });
    });
  });
});