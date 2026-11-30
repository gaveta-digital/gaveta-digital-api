import { fireEvent, render, screen } from '@testing-library/react-native';
import { CampoSelecao } from '../CampoSelecao';
import { cores } from '../../theme';

describe('CampoSelecao', () => {
  test('mostra o rótulo e o valor escolhido', async () => {
    await render(<CampoSelecao label="Categoria" valor="Alimentação" onPress={() => {}} />);

    expect(screen.getByText('Categoria')).toBeTruthy();
    expect(screen.getByText('Alimentação')).toBeTruthy();
  });

  test('sem valor, mostra o placeholder em cinza', async () => {
    await render(<CampoSelecao label="Data" placeholder="dd/mm/aaaa" onPress={() => {}} />);

    expect(screen.getByText('dd/mm/aaaa').props.style.color).toBe(cores.textoPlaceholder);
  });

  test('com valor, o texto é o principal', async () => {
    await render(<CampoSelecao label="Data" valor="15/11/2026" placeholder="dd/mm/aaaa" onPress={() => {}} />);

    expect(screen.getByText('15/11/2026').props.style.color).toBe(cores.textoPrincipal);
    expect(screen.queryByText('dd/mm/aaaa')).toBeNull();
  });

  test('é um botão cujo nome acessível diz o campo e o valor', async () => {
    await render(<CampoSelecao label="Data" valor="15/11/2026" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Data: 15/11/2026' })).toBeTruthy();
  });

  test('sem valor, o nome acessível diz "não informado"', async () => {
    await render(<CampoSelecao label="Data" onPress={() => {}} />);

    expect(screen.getByRole('button', { name: 'Data: não informado' })).toBeTruthy();
  });

  test('toque abre a escolha', async () => {
    const aoTocar = jest.fn();
    await render(<CampoSelecao label="Data" valor="15/11/2026" onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button'));

    expect(aoTocar).toHaveBeenCalledTimes(1);
  });

  test('desabilitado não responde ao toque', async () => {
    const aoTocar = jest.fn();
    await render(<CampoSelecao label="Data" valor="15/11/2026" desabilitado onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button'));

    expect(aoTocar).not.toHaveBeenCalled();
    expect(screen.getByRole('button').props.accessibilityState.disabled).toBe(true);
  });

  test('mostra o erro embaixo', async () => {
    await render(<CampoSelecao label="Data" valor="15/11/2026" erro="A data não pode ser futura." onPress={() => {}} />);

    expect(screen.getByText('A data não pode ser futura.')).toBeTruthy();
  });

  test('destaque mostra a dica embaixo', async () => {
    await render(<CampoSelecao label="Data" destaque dica="A IA não leu este campo." onPress={() => {}} />);

    expect(screen.getByText('A IA não leu este campo.')).toBeTruthy();
  });
});
