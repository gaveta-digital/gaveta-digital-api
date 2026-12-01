import { fireEvent, render, screen } from '@testing-library/react-native';
import { Botao } from '../Botao';

describe('Botao', () => {
  test('mostra o título, é um botão e responde ao toque', async () => {
    const aoTocar = jest.fn();
    await render(<Botao titulo="Salvar" onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(aoTocar).toHaveBeenCalledTimes(1);
  });

  test('com ícone, o ícone aparece junto do título sem mudar o nome acessível', async () => {
    await render(<Botao titulo="Editar" icone="create-outline" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByText('Editar')).toBeTruthy();
  });

  test('carregando: some o texto, mas o nome acessível continua e o botão não responde', async () => {
    const aoTocar = jest.fn();
    await render(<Botao titulo="Salvar" carregando onPress={aoTocar} />);

    const botao = screen.getByRole('button', { name: 'Salvar' });
    await fireEvent.press(botao);

    expect(aoTocar).not.toHaveBeenCalled();
    expect(botao.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  });

  test('desabilitado não responde ao toque', async () => {
    const aoTocar = jest.fn();
    await render(<Botao titulo="Salvar" disabled onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(aoTocar).not.toHaveBeenCalled();
  });

  test('Salvar (sucesso) desabilitado fica cinza; habilitado, verde; carregando, verde', async () => {
    const fundo = () => [].concat(screen.getByRole('button', { name: 'X' }).props.style).flat().reduce((a, b) => ({ ...a, ...b }), {}).backgroundColor;

    const { rerender } = await render(<Botao titulo="X" variante="sucesso" disabled onPress={() => {}} />);
    expect(fundo()).toBe('#E0E0E0');

    await rerender(<Botao titulo="X" variante="sucesso" onPress={() => {}} />);
    expect(fundo()).toBe('#2E7D32');

    await rerender(<Botao titulo="X" variante="sucesso" carregando onPress={() => {}} />);
    expect(fundo()).toBe('#2E7D32');
  });

  test.each([
    ['perigo', '#D32F2F'],
    ['primarioPlano', '#1A237E'],
    ['sucesso', '#2E7D32'],
  ])('a variante %s tem o fundo %s', async (variante, fundo) => {
    await render(<Botao titulo="X" variante={variante} onPress={() => {}} />);
    const estilo = [].concat(screen.getByRole('button', { name: 'X' }).props.style).flat().reduce((a, b) => ({ ...a, ...b }), {});

    expect(estilo.backgroundColor).toBe(fundo);
  });
});
