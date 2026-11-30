import { fireEvent, render, screen } from '@testing-library/react-native';
import { SeletorCategoria } from '../SeletorCategoria';

const CATEGORIAS = [
  { id: 'c1', nome: 'Alimentação' },
  { id: 'c2', nome: 'Transporte' },
  { id: 'c3', nome: 'Outros' },
];

function montar(props = {}) {
  const aoEscolher = jest.fn();
  const aoFechar = jest.fn();
  return {
    aoEscolher,
    aoFechar,
    pronto: render(
      <SeletorCategoria visivel categorias={CATEGORIAS} selecionadaId="c2" aoEscolher={aoEscolher} aoFechar={aoFechar} {...props} />
    ),
  };
}

describe('SeletorCategoria', () => {
  test('lista todas as categorias do usuário', async () => {
    await montar().pronto;

    expect(screen.getByText('Escolher categoria')).toBeTruthy();
    CATEGORIAS.forEach((categoria) => expect(screen.getByText(categoria.nome)).toBeTruthy());
  });

  test('marca a categoria atual como selecionada (só ela)', async () => {
    await montar().pronto;

    expect(screen.getByRole('button', { name: 'Transporte' }).props.accessibilityState.selected).toBe(true);
    expect(screen.getByRole('button', { name: 'Alimentação' }).props.accessibilityState.selected).toBe(false);
    expect(screen.getByRole('button', { name: 'Outros' }).props.accessibilityState.selected).toBe(false);
  });

  test('tocar em uma categoria entrega o id dela', async () => {
    const { aoEscolher, pronto } = montar();
    await pronto;

    await fireEvent.press(screen.getByRole('button', { name: 'Alimentação' }));

    expect(aoEscolher).toHaveBeenCalledTimes(1);
    expect(aoEscolher).toHaveBeenCalledWith('c1');
  });

  test('Cancelar fecha sem escolher', async () => {
    const { aoEscolher, aoFechar, pronto } = montar();
    await pronto;

    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoEscolher).not.toHaveBeenCalled();
  });

  test('sem categorias, explica e ainda deixa fechar', async () => {
    const { aoFechar, pronto } = montar({ categorias: [] });
    await pronto;

    expect(screen.getByText('Você ainda não tem categorias.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(aoFechar).toHaveBeenCalled();
  });

  test('fechado, não mostra nada', async () => {
    await montar({ visivel: false }).pronto;

    expect(screen.queryByText('Escolher categoria')).toBeNull();
  });
});
