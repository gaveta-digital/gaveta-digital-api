import { Linking } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import SobreApp from '../../app/sobre';
import { EQUIPE } from '../../src/constants/sobreApp';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '2.3.4' } } }));

describe('Tela "Sobre o app"', () => {
  let abrirUrl;

  beforeEach(() => {
    jest.clearAllMocks();
    abrirUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  });

  test('título, nome do app e a versão do app.json', async () => {
    await render(<SobreApp />);

    expect(screen.getByRole('header', { name: 'Sobre o app' })).toBeTruthy();
    expect(screen.getByText('Gaveta Digital')).toBeTruthy();
    expect(screen.getByText('Versão 2.3.4')).toBeTruthy();
  });

  test('tem o botão de voltar do cabeçalho', async () => {
    await render(<SobreApp />);

    expect(screen.getByRole('button', { name: 'Voltar' })).toBeTruthy();
  });

  test('explica o que o app faz', async () => {
    await render(<SobreApp />);

    expect(screen.getByRole('header', { name: 'O que é' })).toBeTruthy();
    expect(screen.getByText(/Fotografe um comprovante e a inteligência artificial/)).toBeTruthy();
  });

  test('lista as cinco pessoas da equipe, com o GitHub de cada uma', async () => {
    await render(<SobreApp />);

    expect(screen.getByRole('header', { name: 'Quem fez' })).toBeTruthy();
    expect(EQUIPE).toHaveLength(5);
    for (const pessoa of EQUIPE) {
      expect(screen.getByText(pessoa.nome)).toBeTruthy();
      expect(screen.getByText(`@${pessoa.github}`)).toBeTruthy();
    }
  });

  test('não mostra matrícula nem turma (dados que ficam só no README)', async () => {
    await render(<SobreApp />);

    expect(screen.queryByText(/569566|T01A|T02A/)).toBeNull();
  });

  test('tocar numa pessoa abre o GitHub dela no navegador', async () => {
    await render(<SobreApp />);

    const ligacao = screen.getByRole('link', { name: 'Maria José Pinho Barros, @dev-mariab' });
    expect(ligacao.props.accessibilityHint).toBe('Abre o perfil no GitHub, no navegador');
    await fireEvent.press(ligacao);

    expect(abrirUrl).toHaveBeenCalledWith('https://github.com/dev-mariab');
  });

  test('"Código-fonte" abre o repositório e informa a licença MIT', async () => {
    await render(<SobreApp />);

    const ligacao = screen.getByRole('link', { name: 'Código-fonte, Licença MIT, código aberto' });
    await fireEvent.press(ligacao);

    expect(abrirUrl).toHaveBeenCalledWith('https://github.com/gaveta-digital/gaveta-digital-api');
  });

  test('se o navegador não abrir, o toque não derruba a tela', async () => {
    abrirUrl.mockRejectedValue(new Error('sem navegador'));
    await render(<SobreApp />);

    await fireEvent.press(screen.getByRole('link', { name: 'Código-fonte, Licença MIT, código aberto' }));

    expect(screen.getByText('Gaveta Digital')).toBeTruthy();
  });
});
