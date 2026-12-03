import { AccessibilityInfo, TextInput } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Login from '../../app/(auth)/login';
import { useAuth } from '../../src/context/AuthContext';

jest.mock('expo-router', () => {
  const React = require('react');
  return {
    router: { replace: jest.fn(), push: jest.fn() },
    useLocalSearchParams: jest.fn(),
    // Como o Link da biblioteca com asChild: o filho vira o botão que navega.
    Link: ({ children, href, replace }) => React.cloneElement(children, {
      onPress: () => require('expo-router').router.replace(href),
      'data-replace': replace,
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

let entrar;

// Quais campos receberam foco (na ordem), pelo rótulo de cada um.
function camposFocados() {
  return TextInput.prototype.focus.mock.contexts.map((campo) => campo.props.accessibilityLabel);
}

async function preencher(email, senha) {
  await fireEvent.changeText(screen.getByLabelText('E-mail'), email);
  await fireEvent.changeText(screen.getByLabelText('Senha'), senha);
}

describe('Tela de Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    entrar = jest.fn().mockResolvedValue(undefined);
    useAuth.mockReturnValue({ entrar });
    useLocalSearchParams.mockReturnValue({});
    jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    TextInput.prototype.focus.mockClear?.();
  });

  describe('visual', () => {
    test('cabeçalho com o nome do app e o lema, e o título do formulário', async () => {
      await render(<Login />);

      expect(screen.getByRole('header', { name: 'Gaveta Digital' })).toBeTruthy();
      expect(screen.getByText('Seus recibos organizados, sempre')).toBeTruthy();
      expect(screen.getByRole('header', { name: 'Bem-vindo de volta' })).toBeTruthy();
    });

    test('textos de apoio em cinza escuro (#757575, 4,6:1), não no #9E9E9E (2,7:1) do protótipo', async () => {
      await render(<Login />);

      expect(screen.getByText('Acesse sua conta para continuar')).toHaveStyle({ color: '#757575' });
      expect(screen.getByText(/Não tem uma conta\?/)).toHaveStyle({ color: '#757575' });
    });

    test('cartão branco de cantos arredondados que sobe sobre o azul, como no Figma', async () => {
      await render(<Login />);

      expect(screen.getByTestId('cartao-auth')).toHaveStyle({ marginTop: -24, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 36 });
      expect(screen.getByTestId('cabecalho-auth')).toHaveStyle({ backgroundColor: '#1A237E', paddingBottom: 64 });
    });

    test('o olho de mostrar senha tem área de toque de pelo menos 44 px', async () => {
      await render(<Login />);

      // ícone de 18 px + folga de 14 de cada lado = 46
      expect(screen.getByRole('button', { name: 'Mostrar senha' }).props.hitSlop).toBe(14);
    });
  });

  describe('entrar', () => {
    test('manda o e-mail e a senha exatamente como digitados', async () => {
      await render(<Login />);
      await preencher('carlos@email.com', 'Senha1234');

      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(entrar).toHaveBeenCalledWith('carlos@email.com', 'Senha1234');
    });

    test('campos vazios: mostra os dois erros e não chama a API', async () => {
      await render(<Login />);

      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(await screen.findAllByText(/obrigatóri/)).toHaveLength(2);
      expect(entrar).not.toHaveBeenCalled();
    });

    test('com erro, o foco vai para o primeiro campo errado e a mensagem é falada', async () => {
      await render(<Login />);

      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(camposFocados()).toEqual(['E-mail']);
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(1);
      expect(AccessibilityInfo.announceForAccessibility.mock.calls[0][0]).toMatch(/obrigatóri/);
    });

    test('e-mail certo e senha vazia: o foco vai para a senha', async () => {
      await render(<Login />);
      await fireEvent.changeText(screen.getByLabelText('E-mail'), 'carlos@email.com');

      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(camposFocados()).toEqual(['Senha']);
    });

    test('digitar no campo limpa o erro dele', async () => {
      await render(<Login />);
      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
      await screen.findAllByText(/obrigatóri/);

      await fireEvent.changeText(screen.getByLabelText('E-mail'), 'c');

      expect(screen.getAllByText(/obrigatóri/)).toHaveLength(1);
    });

    test('401: "E-mail ou senha incorretos"', async () => {
      entrar.mockRejectedValue(erroHttp(401));
      await render(<Login />);
      await preencher('carlos@email.com', 'Errada123');

      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(await screen.findByText('E-mail ou senha incorretos')).toBeTruthy();
    });

    test('sem conexão: "Sem conexão com o servidor."', async () => {
      entrar.mockRejectedValue(SEM_CONEXAO);
      await render(<Login />);
      await preencher('carlos@email.com', 'Senha1234');

      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(await screen.findByText('Sem conexão com o servidor.')).toBeTruthy();
    });

    test('enquanto entra, o botão fica ocupado e um segundo toque não envia de novo', async () => {
      let terminar;
      entrar.mockImplementation(() => new Promise((resolver) => { terminar = resolver; }));
      await render(<Login />);
      await preencher('carlos@email.com', 'Senha1234');

      void fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
      await waitFor(() => expect(screen.getByRole('button', { name: 'Entrar' }).props.accessibilityState.busy).toBe(true));
      await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

      expect(entrar).toHaveBeenCalledTimes(1);
      terminar();
    });
  });

  describe('avisos que vêm de outras telas', () => {
    test('sessão expirada', async () => {
      useLocalSearchParams.mockReturnValue({ sessaoExpirada: '1' });
      await render(<Login />);

      expect(screen.getByText('Sua sessão expirou. Entre novamente.')).toBeTruthy();
    });

    test('conta criada', async () => {
      useLocalSearchParams.mockReturnValue({ contaCriada: '1' });
      await render(<Login />);

      expect(screen.getByText('Conta criada! Entre com seu e-mail e senha.')).toBeTruthy();
    });
  });

  describe('senha', () => {
    test('o olho mostra e oculta a senha, e o rótulo acompanha', async () => {
      await render(<Login />);
      expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(true);

      await fireEvent.press(screen.getByRole('button', { name: 'Mostrar senha' }));

      expect(screen.getByLabelText('Senha').props.secureTextEntry).toBe(false);
      expect(screen.getByRole('button', { name: 'Ocultar senha' })).toBeTruthy();
    });
  });

  test('"Criar Conta" leva ao cadastro e tem dica para leitor de tela', async () => {
    await render(<Login />);

    const ligacao = screen.getByRole('link', { name: 'Criar Conta' });
    expect(ligacao.props.accessibilityHint).toBe('Abre a tela para criar uma conta');
    await fireEvent.press(ligacao);

    expect(router.replace).toHaveBeenCalledWith('/cadastro');
  });
});
