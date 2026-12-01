import { fireEvent, render, screen } from '@testing-library/react-native';
import { BotaoCamera, ESPACO_PARA_O_BOTAO } from '../BotaoCamera';

// O ícone é trocado por um Text que expõe as props, para conferir qual ícone, tamanho e cor.
jest.mock('@expo/vector-icons/Ionicons', () => {
  const { Text } = require('react-native');
  const React = require('react');
  return (props) => React.createElement(Text, { testID: 'icone', ...props });
});

const estiloDoBotao = () => [].concat(screen.getByRole('button').props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});

describe('BotaoCamera', () => {
  test('é um botão com nome e dica que dizem o que ele faz', async () => {
    await render(<BotaoCamera onPress={() => {}} />);

    const botao = screen.getByRole('button', { name: 'Adicionar comprovante' });
    expect(botao.props.accessibilityHint).toBe('Abre a câmera para fotografar um comprovante');
  });

  test('responde ao toque', async () => {
    const aoTocar = jest.fn();
    await render(<BotaoCamera onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar comprovante' }));

    expect(aoTocar).toHaveBeenCalledTimes(1);
  });

  test('é um círculo verde de 60, no canto inferior direito, como no Figma', async () => {
    await render(<BotaoCamera onPress={() => {}} />);
    const estilo = estiloDoBotao();

    expect(estilo.backgroundColor).toBe('#2E7D32');
    expect(estilo.width).toBe(60);
    expect(estilo.height).toBe(60);
    expect(estilo.borderRadius).toBe(30);
    expect(estilo.position).toBe('absolute');
    expect(estilo.right).toBe(20);
    expect(estilo.bottom).toBe(24);
  });

  test('o ícone é uma câmera de verdade (não o emoji), branca', async () => {
    await render(<BotaoCamera onPress={() => {}} />);

    expect(screen.queryByText('📷')).toBeNull();
    const icone = screen.getByTestId('icone');
    expect(icone.props.name).toBe('camera-outline');
    expect(icone.props.size).toBe(28);
    expect(icone.props.color).toBe('#FFFFFF');
  });

  test('o estilo passado de fora ajusta a posição', async () => {
    await render(<BotaoCamera onPress={() => {}} estilo={{ bottom: 100 }} />);

    expect(estiloDoBotao().bottom).toBe(100);
  });

  test('o espaço reservado no fim da lista cobre o botão inteiro (altura + distância da base) com folga', async () => {
    await render(<BotaoCamera onPress={() => {}} />);
    const { height, bottom } = estiloDoBotao();

    expect(ESPACO_PARA_O_BOTAO).toBeGreaterThanOrEqual(height + bottom);
    expect(ESPACO_PARA_O_BOTAO - (height + bottom)).toBeGreaterThanOrEqual(12);
  });
});
