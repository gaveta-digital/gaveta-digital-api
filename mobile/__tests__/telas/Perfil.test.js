import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import Perfil from '../../app/(tabs)/perfil';
import { useAuth } from '../../src/context/AuthContext';
import { usuarioService } from '../../src/services/usuarioService';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) },
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('../../src/context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../src/services/usuarioService', () => ({
  usuarioService: { obterPerfil: jest.fn(), atualizarPerfil: jest.fn() },
}));

const CARLOS = { id: 'u1', nome: 'Carlos Mendes', email: 'carlos.mendes@email.com' };
const resposta = (dados) => ({ data: { status: 'sucesso', data: dados } });
const erroHttp = (status, data = {}) => ({ response: { status, data } });
const SEM_CONEXAO = { request: {}, message: 'Network Error' };

let atualizarUsuario;
let sair;

function entrarComo(usuario) {
  useAuth.mockReturnValue({ usuario, atualizarUsuario, sair });
}

async function abrir({ usuario = CARLOS } = {}) {
  entrarComo(usuario);
  await render(<Perfil />);
  await screen.findByText(CARLOS.email);
}

describe('Tela de Perfil', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    atualizarUsuario = jest.fn().mockResolvedValue(undefined);
    sair = jest.fn().mockResolvedValue(undefined);
    usuarioService.obterPerfil.mockResolvedValue(resposta(CARLOS));
    usuarioService.atualizarPerfil.mockResolvedValue(resposta({ ...CARLOS, nome: 'Carlos Alberto Mendes' }));
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  });

  describe('visual', () => {
    test('título "Meu Perfil" centralizado, com bastante azul embaixo para o cartão subir', async () => {
      await abrir();

      expect(screen.getByRole('header', { name: 'Meu Perfil' })).toHaveStyle({ textAlign: 'center', fontSize: 22 });
    });

    test('mostra as iniciais, o nome e o e-mail', async () => {
      await abrir();

      expect(screen.getByText('CM')).toBeTruthy();
      expect(screen.getByText('Carlos Mendes')).toBeTruthy();
      expect(screen.getByText('carlos.mendes@email.com')).toBeTruthy();
    });

    test('as ações da conta ficam num cartão neutro e "Sair" separado embaixo, em rosa claro com texto vermelho', async () => {
      await abrir();

      expect(screen.getByRole('button', { name: 'Editar nome' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Sobre o app' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Sair' })).toHaveStyle({ backgroundColor: '#FFEBEE', borderColor: '#FFCDD2', borderRadius: 14 });
    });

    test('a ordem na tela é: identidade, Editar nome, Sobre o app e, por último, Sair', async () => {
      await abrir();

      const ordem = screen.getAllByRole('button').map((botao) => botao.props.accessibilityLabel);
      expect(ordem).toEqual(['Editar nome', 'Sobre o app', 'Sair']);
    });

    test('o e-mail pode ser selecionado para copiar', async () => {
      await abrir();

      expect(screen.getByText('carlos.mendes@email.com').props.selectable).toBe(true);
    });
  });

  describe('carregamento', () => {
    test('com os dados do login, o cartão aparece na hora e o perfil atualiza por trás', async () => {
      entrarComo(CARLOS);
      let responder;
      usuarioService.obterPerfil.mockImplementation(() => new Promise((resolver) => { responder = resolver; }));

      await render(<Perfil />);

      // a rede ainda não respondeu e já mostra o que o app tem salvo, sem rodinha
      expect(screen.getByText('Carlos Mendes')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();

      await act(async () => { responder(resposta({ ...CARLOS, nome: 'Carlos M. Souza' })); });

      expect(await screen.findByText('Carlos M. Souza')).toBeTruthy();
      expect(atualizarUsuario).toHaveBeenCalledWith({ id: 'u1', nome: 'Carlos M. Souza', email: CARLOS.email });
    });

    test('sem dados salvos, espera o perfil chegar da API', async () => {
      await abrir({ usuario: null });

      expect(usuarioService.obterPerfil).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Carlos Mendes')).toBeTruthy();
    });

    test('sem dados e sem conexão: mostra o erro, "Tentar de novo" e ainda deixa sair da conta', async () => {
      entrarComo(null);
      usuarioService.obterPerfil.mockRejectedValueOnce(SEM_CONEXAO);
      await render(<Perfil />);

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();

      usuarioService.obterPerfil.mockResolvedValueOnce(resposta(CARLOS));
      await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));

      expect(await screen.findByText('carlos.mendes@email.com')).toBeTruthy();
    });

    test('com dados salvos e sem conexão: o cartão continua e um aviso explica', async () => {
      entrarComo(CARLOS);
      usuarioService.obterPerfil.mockRejectedValue(SEM_CONEXAO);
      await render(<Perfil />);

      expect(await screen.findByText(/Não foi possível atualizar seus dados agora\. Sem conexão com o servidor\./)).toBeTruthy();
      expect(screen.getByText('Carlos Mendes')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Editar nome' })).toBeTruthy();
    });

    test('resposta fora do formato: usa a mensagem de formato inválido', async () => {
      entrarComo(null);
      usuarioService.obterPerfil.mockResolvedValue({ data: { data: { nome: 'sem id' } } });
      await render(<Perfil />);

      expect(await screen.findByText('Recebemos uma resposta inválida do servidor.')).toBeTruthy();
    });
  });

  describe('sair da conta', () => {
    test('pede confirmação e só sai depois do "Sair" da janela', async () => {
      await abrir();
      const botao = screen.getByRole('button', { name: 'Sair' });
      expect(botao.props.accessibilityHint).toBe('Pede confirmação antes de sair da conta');

      await fireEvent.press(botao);
      expect(await screen.findByText('Sair da conta?')).toBeTruthy();
      expect(sair).not.toHaveBeenCalled();

      const botoes = screen.getAllByRole('button', { name: 'Sair' });
      await fireEvent.press(botoes.at(-1));

      await waitFor(() => expect(sair).toHaveBeenCalledTimes(1));
    });

    test('"Cancelar" na janela não sai', async () => {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Sair' }));
      await screen.findByText('Sair da conta?');

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(sair).not.toHaveBeenCalled();
      expect(screen.queryByText('Sair da conta?')).toBeNull();
    });
  });

  describe('editar o nome', () => {
    async function abrirEdicao() {
      await abrir();
      await fireEvent.press(screen.getByRole('button', { name: 'Editar nome' }));
      return screen.findByDisplayValue('Carlos Mendes');
    }

    test('"Editar nome" tem dica para leitor de tela', async () => {
      await abrir();

      expect(screen.getByRole('button', { name: 'Editar nome' }).props.accessibilityHint).toBe('Abre o campo para mudar o seu nome');
    });

    test('abre com o nome atual e esconde "Sobre o app" enquanto edita', async () => {
      await abrirEdicao();

      expect(screen.getByRole('button', { name: 'Salvar nome' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Sobre o app' })).toBeNull();
    });

    test('salva o nome novo, mostra o aviso de sucesso e atualiza os dados do app', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Carlos Alberto Mendes');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));

      expect(await screen.findByText('Nome atualizado com sucesso.')).toBeTruthy();
      expect(usuarioService.atualizarPerfil).toHaveBeenCalledWith('Carlos Alberto Mendes');
      expect(screen.getByText('Carlos Alberto Mendes')).toBeTruthy();
      expect(atualizarUsuario).toHaveBeenLastCalledWith({ ...CARLOS, nome: 'Carlos Alberto Mendes' });
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Nome atualizado com sucesso.');
    });

    test('sem mudar o nome, só fecha: não chama a API nem avisa de sucesso', async () => {
      await abrirEdicao();

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));

      await waitFor(() => expect(screen.queryByRole('button', { name: 'Salvar nome' })).toBeNull());
      expect(usuarioService.atualizarPerfil).not.toHaveBeenCalled();
      expect(screen.queryByText('Nome atualizado com sucesso.')).toBeNull();
    });

    test('só um nome (sem sobrenome): mostra o erro embaixo do campo e não chama a API', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Carlos');

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));

      expect(await screen.findByText('Informe nome e sobrenome.')).toBeTruthy();
      expect(usuarioService.atualizarPerfil).not.toHaveBeenCalled();
    });

    test('digitar de novo limpa o erro do campo', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Carlos');
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));
      await screen.findByText('Informe nome e sobrenome.');

      await fireEvent.changeText(screen.getByDisplayValue('Carlos'), 'Carlos M');

      expect(screen.queryByText('Informe nome e sobrenome.')).toBeNull();
    });

    test('400 da API: a mensagem aparece embaixo do campo', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Carlos Alberto Mendes');
      usuarioService.atualizarPerfil.mockRejectedValue(erroHttp(400, { erro: 'Nome inválido.' }));

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));

      expect(await screen.findByText('Nome inválido.')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Salvar nome' })).toBeTruthy();
    });

    test('sem conexão ao salvar: aviso geral e o formulário continua aberto', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Carlos Alberto Mendes');
      usuarioService.atualizarPerfil.mockRejectedValue(SEM_CONEXAO);

      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
      expect(screen.getByDisplayValue('Carlos Alberto Mendes')).toBeTruthy();
    });

    test('"Cancelar" fecha o formulário sem salvar', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Outro Nome Qualquer');

      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

      expect(usuarioService.atualizarPerfil).not.toHaveBeenCalled();
      expect(screen.getByText('Carlos Mendes')).toBeTruthy();
    });

    test('enquanto salva, os botões ficam ocupados e não dá para salvar duas vezes', async () => {
      const campo = await abrirEdicao();
      await fireEvent.changeText(campo, 'Carlos Alberto Mendes');
      let terminar;
      usuarioService.atualizarPerfil.mockImplementation(() => new Promise((resolver) => { terminar = () => resolver(resposta({ ...CARLOS, nome: 'Carlos Alberto Mendes' })); }));

      // sem await: o toque só termina quando a API responder
      void fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Salvar nome' }).props.accessibilityState.busy).toBe(true));
      await fireEvent.press(screen.getByRole('button', { name: 'Salvar nome' }));

      expect(usuarioService.atualizarPerfil).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: 'Cancelar' }).props.accessibilityState.disabled).toBe(true);
      await act(async () => { terminar(); });
    });
  });

  describe('sobre o app', () => {
    test('uma linha abre a tela "Sobre o app", com dica para leitor de tela', async () => {
      await abrir();

      const linha = screen.getByRole('button', { name: 'Sobre o app' });
      expect(linha.props.accessibilityHint).toBe('Abre a tela com as informações do aplicativo');
      expect(screen.getByText('Versão, equipe e código-fonte')).toBeTruthy();

      await fireEvent.press(linha);

      expect(router.push).toHaveBeenCalledWith('/sobre');
    });
  });
});
