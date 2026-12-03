import { AccessibilityInfo, TextInput } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import Cadastro from '../../app/(auth)/cadastro';
import { useAuth } from '../../src/context/AuthContext';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { replace: jest.fn(), push: jest.fn() },
    Link: ({ children, href }) => React.cloneElement(children, {
      onPress: () => require('expo-router').router.replace(href),
    }),
  };
});
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('../../src/context/AuthContext', () => ({ useAuth: jest.fn() }));

const erroHttp = (status, data = {}) => ({ response: { status, data } });
const SEM_CONEXAO = { request: {}, message: 'Network Error' };

let cadastrarEEntrar;

function camposFocados() {
  return TextInput.prototype.focus.mock.contexts.map((campo) => campo.props.accessibilityLabel);
}

async function preencher({ nome = 'Carlos Mendes', email = 'carlos@email.com', senha = 'Senha1234', confirmarSenha = senha } = {}) {
  await fireEvent.changeText(screen.getByLabelText('Nome completo'), nome);
  await fireEvent.changeText(screen.getByLabelText('E-mail'), email);
  await fireEvent.changeText(screen.getByLabelText('Senha'), senha);
  await fireEvent.changeText(screen.getByLabelText('Confirmar senha'), confirmarSenha);
}

const rotulos = (itens) => itens.map((item) => item.props.accessibilityLabel);

describe('Tela de Cadastro', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    cadastrarEEntrar = jest.fn().mockResolvedValue(undefined);
    useAuth.mockReturnValue({ cadastrarEEntrar });
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  });

  describe('visual', () => {
    test('cabeçalho "Criar Conta" e o título "Seus dados" (os dois são anunciados como título)', async () => {
      await render(<Cadastro />);

      expect(screen.getByRole('header', { name: 'Criar Conta' })).toBeTruthy();
      expect(screen.getByText('Comece a organizar seus comprovantes hoje')).toBeTruthy();
      expect(screen.getByRole('header', { name: 'Seus dados' })).toBeTruthy();
    });

    test('espaços do frame do Cadastro: 56 embaixo do azul e 32 no topo do cartão', async () => {
      await render(<Cadastro />);

      expect(screen.getByTestId('cabecalho-auth')).toHaveStyle({ paddingBottom: 56, paddingHorizontal: 24 });
      expect(screen.getByTestId('cartao-auth')).toHaveStyle({ paddingTop: 32, marginTop: -24 });
    });

    test('"Já possui cadastro?" em cinza escuro (#757575)', async () => {
      await render(<Cadastro />);

      expect(screen.getByText(/Já possui cadastro\?/)).toHaveStyle({ color: '#757575' });
    });

    test('o botão "Criar conta" é verde', async () => {
      await render(<Cadastro />);

      expect(screen.getByRole('button', { name: 'Criar conta' })).toHaveStyle({ backgroundColor: '#2E7D32' });
    });
  });

  describe('requisitos da senha', () => {
    test('começam todos pendentes, com o texto de cada um', async () => {
      await render(<Cadastro />);

      expect(rotulos(screen.getAllByLabelText(/: pendente$/))).toEqual([
        '8 ou mais caracteres: pendente',
        'Uma letra maiúscula: pendente',
        'Uma letra minúscula: pendente',
        'Um número: pendente',
      ]);
    });

    test('vão sendo marcados enquanto a senha é digitada', async () => {
      await render(<Cadastro />);

      await fireEvent.changeText(screen.getByLabelText('Senha'), 'abc');
      expect(screen.getByLabelText('Uma letra minúscula: atendido')).toBeTruthy();
      expect(screen.getByLabelText('8 ou mais caracteres: pendente')).toBeTruthy();

      await fireEvent.changeText(screen.getByLabelText('Senha'), 'Abcdefg1');
      expect(screen.getAllByLabelText(/: atendido$/)).toHaveLength(4);
      expect(screen.queryAllByLabelText(/: pendente$/)).toHaveLength(0);
    });
  });

  describe('criar conta', () => {
    test('manda nome, e-mail e senha', async () => {
      await render(<Cadastro />);
      await preencher();

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(cadastrarEEntrar).toHaveBeenCalledWith({ nome: 'Carlos Mendes', email: 'carlos@email.com', senha: 'Senha1234' });
    });

    test('formulário vazio: erros nos campos, nada é enviado e o foco vai para o nome', async () => {
      await render(<Cadastro />);

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByText('Nome é obrigatório.')).toBeTruthy();
      expect(cadastrarEEntrar).not.toHaveBeenCalled();
      expect(camposFocados()).toEqual(['Nome completo']);
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Nome é obrigatório.');
    });

    test('só o nome certo: o foco vai para o e-mail', async () => {
      await render(<Cadastro />);
      await fireEvent.changeText(screen.getByLabelText('Nome completo'), 'Carlos Mendes');

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(camposFocados()).toEqual(['E-mail']);
    });

    test('senha fraca: o foco vai para a senha', async () => {
      await render(<Cadastro />);
      await preencher({ senha: 'abc', confirmarSenha: 'abc' });

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByText('Senha deve ter no mínimo 8 caracteres, maiúscula, minúscula e número.')).toBeTruthy();
      expect(camposFocados()).toEqual(['Senha']);
    });

    test('senhas diferentes: o foco vai para a confirmação', async () => {
      await render(<Cadastro />);
      await preencher({ senha: 'Senha1234', confirmarSenha: 'Senha12345' });

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByText('As senhas não conferem.')).toBeTruthy();
      expect(camposFocados()).toEqual(['Confirmar senha']);
    });

    test('e-mail já cadastrado (409): erro embaixo do campo de e-mail', async () => {
      cadastrarEEntrar.mockRejectedValue(erroHttp(409));
      await render(<Cadastro />);
      await preencher();

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByText('E-mail já cadastrado')).toBeTruthy();
    });

    test('sem conexão: aviso geral no alto do formulário', async () => {
      cadastrarEEntrar.mockRejectedValue(SEM_CONEXAO);
      await render(<Cadastro />);
      await preencher();

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
    });

    test('conta criada mas o login automático falhou: vai para o Login com o aviso', async () => {
      cadastrarEEntrar.mockRejectedValue({ contaCriada: true });
      await render(<Cadastro />);
      await preencher();

      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/login', params: { contaCriada: '1' } }));
    });

    test('enquanto envia, o botão fica ocupado e um segundo toque não envia de novo', async () => {
      let terminar;
      cadastrarEEntrar.mockImplementation(() => new Promise((resolver) => { terminar = resolver; }));
      await render(<Cadastro />);
      await preencher();

      void fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Criar conta' }).props.accessibilityState.busy).toBe(true));
      await fireEvent.press(screen.getByRole('button', { name: 'Criar conta' }));

      expect(cadastrarEEntrar).toHaveBeenCalledTimes(1);
      terminar();
    });
  });

  describe('senhas', () => {
    test('cada olho mostra e oculta só o campo dele', async () => {
      await render(<Cadastro />);

      await fireEvent.press(screen.getByRole('button', { name: 'Mostrar senha' }));

      expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(false);
      expect(screen.getByLabelText('Confirmar senha').props.secureTextEntry).toBe(true);
      expect(screen.getByRole('button', { name: 'Mostrar confirmação de senha' })).toBeTruthy();
    });

    test('os olhos têm área de toque de pelo menos 44 px', async () => {
      await render(<Cadastro />);

      expect(screen.getByRole('button', { name: 'Mostrar senha' }).props.hitSlop).toBe(14);
      expect(screen.getByRole('button', { name: 'Mostrar confirmação de senha' }).props.hitSlop).toBe(14);
    });
  });

  test('"Já tenho conta" leva ao login e tem dica para leitor de tela', async () => {
    await render(<Cadastro />);

    const ligacao = screen.getByRole('link', { name: 'Já tenho conta' });
    expect(ligacao.props.accessibilityHint).toBe('Volta para a tela de entrar');
    await fireEvent.press(ligacao);

    expect(router.replace).toHaveBeenCalledWith('/login');
  });
});
