import { AccessibilityInfo, StyleSheet } from 'react-native';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { StatusBar } from 'expo-status-bar';
import Categorias from '../../app/(tabs)/categorias';
import { ESPACO_PARA_O_BOTAO } from '../../src/components/BotaoFlutuante';
import { categoriaService } from '../../src/services/categoriaService';

jest.mock('expo-router', () => {
  const { useEffect } = require('react');
  return {
    router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
    // Como a tela real: roda ao entrar em foco (aqui, ao montar).
    useFocusEffect: (efeito) => useEffect(efeito, [efeito]),
  };
});

jest.mock('expo-status-bar', () => ({ StatusBar: jest.fn(() => null) }));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock('../../src/services/categoriaService', () => ({
  categoriaService: { listar: jest.fn(), criar: jest.fn(), atualizar: jest.fn(), remover: jest.fn() },
}));

const CATEGORIAS = [
  { id: 'c1', nome: 'Alimentação' },
  { id: 'c2', nome: 'Transporte' },
  { id: 'c3', nome: 'Outros' },
];

const erroHttp = (status, data = {}) => ({ response: { status, data } });
const SEM_CONEXAO = { request: {}, message: 'Network Error' };

async function abrir(categorias = CATEGORIAS) {
  categoriaService.listar.mockResolvedValue({ data: categorias });
  await render(<Categorias />);
  if (categorias.length) await screen.findByText(categorias[0].nome);
}

describe('Tela de Categorias', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    categoriaService.criar.mockResolvedValue({ data: {} });
    categoriaService.atualizar.mockResolvedValue({ data: {} });
    categoriaService.remover.mockResolvedValue({ data: {} });
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  });

  describe('visual', () => {
    test('barra de status clara sobre o cabeçalho azul (como a Lista)', async () => {
      await abrir();

      expect(StatusBar.mock.calls[0][0]).toMatchObject({ style: 'light' });
    });

    test('cabeçalho com o título e o subtítulo do Figma', async () => {
      await abrir();

      expect(screen.getByRole('header', { name: 'Categorias' })).toBeTruthy();
      expect(screen.getByText('Organize seus tipos de despesa')).toBeTruthy();
    });

    test('"Nova categoria" é um botão redondo e verde flutuando no canto, como a câmera da Lista (não está mais no cabeçalho)', async () => {
      await abrir();

      const botao = screen.getByRole('button', { name: 'Nova categoria' });
      expect(botao).toHaveStyle({ position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: '#2E7D32' });
      expect(botao.props.accessibilityHint).toBe('Abre a janela para criar uma categoria');
      expect(screen.queryByText('+ Nova categoria')).toBeNull();
    });

    test('a lista deixa espaço embaixo para o último cartão não ficar escondido pelo botão', async () => {
      await abrir();

      const { paddingBottom } = StyleSheet.flatten(screen.getByTestId('lista-de-categorias').props.contentContainerStyle);
      expect(paddingBottom).toBe(ESPACO_PARA_O_BOTAO);
      expect(ESPACO_PARA_O_BOTAO).toBeGreaterThanOrEqual(60 + 24);
    });

    test('mostra todas as categorias, uma por cartão', async () => {
      await abrir();

      expect(screen.getByText('Alimentação')).toBeTruthy();
      expect(screen.getByText('Transporte')).toBeTruthy();
      expect(screen.getByText('Outros')).toBeTruthy();
    });

    test('"Outros" é padrão: mostra o cadeado e não tem botões de editar nem de excluir', async () => {
      await abrir();

      expect(screen.getByLabelText('Categoria padrão, não pode ser alterada')).toBeTruthy();
      expect(screen.getByText('Padrão')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Editar categoria Outros' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Excluir categoria Outros' })).toBeNull();
    });

    test('as demais têm editar e excluir, com nome da categoria e dica para quem usa leitor de tela', async () => {
      await abrir();

      const editar = screen.getByRole('button', { name: 'Editar categoria Transporte' });
      const excluir = screen.getByRole('button', { name: 'Excluir categoria Transporte' });
      expect(editar.props.accessibilityHint).toBe('Abre a janela para mudar o nome');
      expect(excluir.props.accessibilityHint).toBe('Pede confirmação antes de excluir');
      expect(editar).toHaveStyle({ width: 38, height: 38, borderRadius: 10 });
      // editar e excluir, como no Detalhe do comprovante: azul-marinho e vermelho fortes, cheios
      expect(editar).toHaveStyle({ backgroundColor: '#1A237E', borderColor: '#1A237E' });
      expect(excluir).toHaveStyle({ backgroundColor: '#D32F2F', borderColor: '#D32F2F' });
      expect(editar.props.hitSlop).toBe(8);
    });
  });

  describe('carregamento', () => {
    test('lista vazia mostra o aviso', async () => {
      await abrir([]);

      expect(await screen.findByText('Nenhuma categoria encontrada.')).toBeTruthy();
    });

    test('falha ao carregar mostra o erro e "Tentar de novo" carrega de novo', async () => {
      categoriaService.listar.mockRejectedValueOnce(SEM_CONEXAO);
      await render(<Categorias />);
      await screen.findByText('Não foi possível carregar as categorias.');

      categoriaService.listar.mockResolvedValueOnce({ data: CATEGORIAS });
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));

      expect(await screen.findByText('Transporte')).toBeTruthy();
      expect(screen.queryByText('Não foi possível carregar as categorias.')).toBeNull();
    });
  });

  describe('criar', () => {
    async function abrirModalCriar() {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Nova categoria' }));
      return screen.findByPlaceholderText('Ex.: Saúde, Lazer...');
    }

    test('cria com o nome sem espaços nas pontas, avisa o sucesso e recarrega a lista', async () => {
      const campo = await abrirModalCriar();
      await fireEvent.changeText(campo, '  Saúde  ');
      categoriaService.listar.mockResolvedValue({ data: [...CATEGORIAS, { id: 'c4', nome: 'Saúde' }] });

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

      await screen.findByText('Categoria criada com sucesso!');
      expect(categoriaService.criar).toHaveBeenCalledWith({ nome: 'Saúde' });
      expect(await screen.findByText('Saúde')).toBeTruthy();
      expect(screen.queryByPlaceholderText('Ex.: Saúde, Lazer...')).toBeNull();
    });

    test('o aviso de sucesso é anunciado para o leitor de tela (o iOS não anuncia sozinho)', async () => {
      const campo = await abrirModalCriar();
      await fireEvent.changeText(campo, 'Saúde');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
      await screen.findByText('Categoria criada com sucesso!');

      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Categoria criada com sucesso!');
    });

    test('nome vazio: mostra o erro no campo e não chama a API', async () => {
      await abrirModalCriar();

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

      expect(await screen.findByText('Categoria é obrigatório.')).toBeTruthy();
      expect(categoriaService.criar).not.toHaveBeenCalled();
      expect(screen.getByPlaceholderText('Ex.: Saúde, Lazer...')).toBeTruthy();
    });

    test('409 (nome repetido): o modal continua aberto com a mensagem', async () => {
      const campo = await abrirModalCriar();
      await fireEvent.changeText(campo, 'Alimentação');
      categoriaService.criar.mockRejectedValue(erroHttp(409));

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

      expect(await screen.findByText('Você já tem uma categoria com esse nome')).toBeTruthy();
      expect(screen.getByPlaceholderText('Ex.: Saúde, Lazer...')).toBeTruthy();
    });

    test('digitar de novo limpa a mensagem de erro', async () => {
      const campo = await abrirModalCriar();
      await fireEvent.changeText(campo, 'Alimentação');
      categoriaService.criar.mockRejectedValue(erroHttp(409));
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
      await screen.findByText('Você já tem uma categoria com esse nome');

      await fireEvent.changeText(screen.getByPlaceholderText('Ex.: Saúde, Lazer...'), 'Alimentação 2');

      expect(screen.queryByText('Você já tem uma categoria com esse nome')).toBeNull();
    });

    test('a prévia mostra a cor da categoria conforme o nome digitado (sem nome, o cinza de "Outros")', async () => {
      const campo = await abrirModalCriar();
      expect(screen.getByTestId('previa-da-categoria')).toHaveStyle({ backgroundColor: '#455A64' });

      await fireEvent.changeText(campo, 'Alimentação');
      expect(screen.getByTestId('previa-da-categoria')).toHaveStyle({ backgroundColor: '#2E7D32' });

      await fireEvent.changeText(campo, 'Transporte');
      expect(screen.getByTestId('previa-da-categoria')).toHaveStyle({ backgroundColor: '#1565C0' });
    });

    test('contador de caracteres acompanha o que se digita e fala o texto por extenso', async () => {
      const campo = await abrirModalCriar();
      expect(screen.getByText('0/50')).toBeTruthy();

      await fireEvent.changeText(campo, 'Saúde');

      expect(screen.getByText('5/50')).toBeTruthy();
      expect(screen.getByLabelText('5 de 50 caracteres')).toBeTruthy();
    });

    test('o campo aceita no máximo 50 caracteres', async () => {
      const campo = await abrirModalCriar();

      expect(campo.props.maxLength).toBe(50);
    });

    test('"Cancelar" fecha o modal sem chamar a API', async () => {
      await abrirModalCriar();

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(screen.queryByPlaceholderText('Ex.: Saúde, Lazer...')).toBeNull();
      expect(categoriaService.criar).not.toHaveBeenCalled();
    });
  });

  describe('editar', () => {
    async function abrirModalEditar() {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Editar categoria Transporte' }));
      return screen.findByDisplayValue('Transporte');
    }

    test('abre com o nome atual, renomeia e avisa o sucesso', async () => {
      const campo = await abrirModalEditar();
      expect(screen.getByText('10/50')).toBeTruthy();
      expect(screen.getByTestId('previa-da-categoria')).toHaveStyle({ backgroundColor: '#1565C0' });
      await fireEvent.changeText(campo, ' Viagens ');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

      await screen.findByText('Categoria renomeada com sucesso!');
      expect(categoriaService.atualizar).toHaveBeenCalledWith('c2', { nome: 'Viagens' });
    });

    test('sem mudar o nome, só fecha: não chama a API nem avisa de sucesso', async () => {
      await abrirModalEditar();

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

      await waitFor(() => expect(screen.queryByDisplayValue('Transporte')).toBeNull());
      expect(categoriaService.atualizar).not.toHaveBeenCalled();
      expect(screen.queryByText('Categoria renomeada com sucesso!')).toBeNull();
    });

    test('409 (já existe outra com esse nome): mantém o modal com a mensagem', async () => {
      const campo = await abrirModalEditar();
      await fireEvent.changeText(campo, 'Alimentação');
      categoriaService.atualizar.mockRejectedValue(erroHttp(409));

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

      expect(await screen.findByText('Você já tem uma categoria com esse nome')).toBeTruthy();
    });
  });

  describe('excluir', () => {
    async function pedirExclusao() {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Excluir categoria Transporte' }));
      return screen.findByText('Esta ação não poderá ser desfeita.');
    }

    test('pede confirmação com o nome da categoria e só exclui depois do "Excluir"', async () => {
      await pedirExclusao();

      expect(screen.getByText('Excluir categoria "Transporte"?')).toBeTruthy();
      expect(categoriaService.remover).not.toHaveBeenCalled();

      await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));

      await screen.findByText('Categoria excluída com sucesso!');
      expect(categoriaService.remover).toHaveBeenCalledWith('c2');
    });

    test('"Cancelar" não exclui', async () => {
      await pedirExclusao();

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(categoriaService.remover).not.toHaveBeenCalled();
      expect(screen.queryByText('Esta ação não poderá ser desfeita.')).toBeNull();
    });

    test('categoria com comprovantes (400): explica por que não dá para excluir', async () => {
      await pedirExclusao();
      categoriaService.remover.mockRejectedValue(erroHttp(400, { erro: 'Não é possível excluir categoria com comprovantes vinculados' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));

      expect(await screen.findByText('Não é possível excluir')).toBeTruthy();
      expect(screen.getByText(/Existem comprovantes na categoria "Transporte"/)).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: 'Entendi' }));
      expect(screen.queryByText('Não é possível excluir')).toBeNull();
    });

    test('sem conexão: mostra o erro com "Tentar de novo"', async () => {
      await pedirExclusao();
      categoriaService.remover.mockRejectedValue(SEM_CONEXAO);

      await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));

      expect(await screen.findByText('Não foi possível excluir a categoria. Verifique sua conexão.')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
    });

    test('erro do servidor (500): aviso vermelho e a lista continua na tela', async () => {
      await pedirExclusao();
      categoriaService.remover.mockRejectedValue(erroHttp(500));

      await fireEvent.press(screen.getByRole('button', { name: 'Excluir' }));

      expect(await screen.findByText('Serviço indisponível no momento. Tente novamente em instantes.')).toBeTruthy();
      expect(screen.getByText('Transporte')).toBeTruthy();
    });
  });

  test('o aviso some sozinho: o de sucesso em 4 segundos', async () => {
    const guardado = global.setTimeout;
    const agendados = [];
    jest.spyOn(global, 'setTimeout').mockImplementation((funcao, tempo, ...resto) => {
      agendados.push({ funcao, tempo });
      return guardado(funcao, 1000000, ...resto);
    });
    await abrir();
    await fireEvent.press(screen.getByRole('button', { name: 'Excluir categoria Transporte' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Excluir' }));
    await screen.findByText('Categoria excluída com sucesso!');

    expect(agendados.some((item) => item.tempo === 4000)).toBe(true);
    global.setTimeout.mockRestore();
  });
});
