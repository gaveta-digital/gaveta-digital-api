import { Platform } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SeletorData } from '../SeletorData';

// O seletor nativo é trocado por uma View que expõe as props recebidas.
jest.mock('@react-native-community/datetimepicker', () => {
  const { View: Vista } = require('react-native');
  const React = require('react');
  return {
    __esModule: true,
    default: (props) => React.createElement(Vista, { testID: 'roda-de-data', ...props }),
    DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
  };
});

const MAXIMA = '2026-11-15';

function montar(props = {}) {
  const funcoes = { aoEscolher: jest.fn(), aoLimpar: jest.fn(), aoFechar: jest.fn() };
  return { ...funcoes, pronto: render(<SeletorData visivel valor="2026-11-10" maxima={MAXIMA} {...funcoes} {...props} />) };
}

function dataDaRoda() {
  const { value } = screen.getByTestId('roda-de-data').props;
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

describe('SeletorData no iOS', () => {
  test('a roda começa na data atual do campo e não passa da data máxima', async () => {
    await montar().pronto;

    const roda = screen.getByTestId('roda-de-data');
    expect(dataDaRoda()).toBe('2026-11-10');
    expect(roda.props.maximumDate.getFullYear()).toBe(2026);
    expect(roda.props.maximumDate.getMonth()).toBe(10);
    expect(roda.props.maximumDate.getDate()).toBe(15);
    expect(roda.props.mode).toBe('date');
    expect(roda.props.locale).toBe('pt-BR');
  });

  test('sem data no campo, a roda começa na data máxima (hoje)', async () => {
    await montar({ valor: '' }).pronto;

    expect(dataDaRoda()).toBe('2026-11-15');
  });

  test('sem informar a data máxima, o limite é o dia de hoje em Fortaleza (nunca futuro)', async () => {
    await montar({ maxima: undefined, valor: '' }).pronto;

    const limite = screen.getByTestId('roda-de-data').props.maximumDate;
    expect(limite.getTime()).toBeLessThanOrEqual(Date.now() + 36 * 60 * 60 * 1000);
    expect(limite.getFullYear()).toBeGreaterThanOrEqual(2026);
  });

  test('escolher na roda e Confirmar entrega a data e fecha', async () => {
    const { aoEscolher, aoFechar, pronto } = montar();
    await pronto;

    await fireEvent(screen.getByTestId('roda-de-data'), 'valueChange', {}, new Date(2026, 10, 3, 12));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(aoEscolher).toHaveBeenCalledWith('2026-11-03');
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  test('Confirmar sem mexer na roda entrega a data que já estava', async () => {
    const { aoEscolher, pronto } = montar();
    await pronto;

    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(aoEscolher).toHaveBeenCalledWith('2026-11-10');
  });

  test('Cancelar fecha sem escolher', async () => {
    const { aoEscolher, aoFechar, pronto } = montar();
    await pronto;

    await fireEvent(screen.getByTestId('roda-de-data'), 'valueChange', {}, new Date(2026, 10, 3, 12));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));

    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoEscolher).not.toHaveBeenCalled();
  });

  test('"Limpar data" aparece quando já há data e limpa', async () => {
    const { aoLimpar, aoFechar, pronto } = montar();
    await pronto;

    await fireEvent.press(screen.getByRole('button', { name: 'Limpar data' }));

    expect(aoLimpar).toHaveBeenCalledTimes(1);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  test('sem data no campo, não há "Limpar data"', async () => {
    await montar({ valor: '' }).pronto;

    expect(screen.queryByRole('button', { name: 'Limpar data' })).toBeNull();
  });

  test('fechado, não mostra nada', async () => {
    await montar({ visivel: false }).pronto;

    expect(screen.queryByText('Escolher data')).toBeNull();
  });

  test('o dia escolhido não anda por causa do fuso (meio-dia local)', async () => {
    const { aoEscolher, pronto } = montar();
    await pronto;

    await fireEvent(screen.getByTestId('roda-de-data'), 'valueChange', {}, new Date(2026, 0, 1, 0, 5));
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(aoEscolher).toHaveBeenCalledWith('2026-01-01');
  });
});

describe('SeletorData no Android', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
    DateTimePickerAndroid.open.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('abre o calendário do sistema com a data atual e o limite de hoje', async () => {
    await montar().pronto;

    expect(DateTimePickerAndroid.open).toHaveBeenCalledTimes(1);
    const opcoes = DateTimePickerAndroid.open.mock.calls[0][0];
    expect(opcoes.mode).toBe('date');
    expect(opcoes.value.getDate()).toBe(10);
    expect(opcoes.maximumDate.getDate()).toBe(15);
    expect(opcoes.neutralButton).toEqual({ label: 'Limpar' });
  });

  test('não desenha nada no app (o calendário é do sistema)', async () => {
    await montar().pronto;

    expect(screen.queryByText('Escolher data')).toBeNull();
    expect(screen.toJSON()).toBeNull();
  });

  test('escolher uma data entrega o texto e fecha', async () => {
    const { aoEscolher, aoFechar, pronto } = montar();
    await pronto;

    DateTimePickerAndroid.open.mock.calls[0][0].onValueChange({}, new Date(2026, 10, 3, 12));

    expect(aoEscolher).toHaveBeenCalledWith('2026-11-03');
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  test('o botão "Limpar" limpa a data e fecha', async () => {
    const { aoLimpar, aoFechar, pronto } = montar();
    await pronto;

    DateTimePickerAndroid.open.mock.calls[0][0].onNeutralButtonPress();

    expect(aoLimpar).toHaveBeenCalledTimes(1);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  test('dispensar o calendário só fecha', async () => {
    const { aoEscolher, aoLimpar, aoFechar, pronto } = montar();
    await pronto;

    DateTimePickerAndroid.open.mock.calls[0][0].onDismiss();

    expect(aoFechar).toHaveBeenCalledTimes(1);
    expect(aoEscolher).not.toHaveBeenCalled();
    expect(aoLimpar).not.toHaveBeenCalled();
  });

  test('sem data no campo, não oferece "Limpar"', async () => {
    await montar({ valor: '' }).pronto;

    expect(DateTimePickerAndroid.open.mock.calls[0][0].neutralButton).toBeUndefined();
  });

  test('fechado, não abre o calendário', async () => {
    await montar({ visivel: false }).pronto;

    expect(DateTimePickerAndroid.open).not.toHaveBeenCalled();
  });
});

