import { formatarDataPorExtenso } from '../formatacao';

describe('formatarDataPorExtenso', () => {
  test.each([
    ['2026-01-05', '5 de janeiro de 2026'],
    ['2026-02-03', '3 de fevereiro de 2026'],
    ['2026-03-10', '10 de março de 2026'],
    ['2026-04-01', '1 de abril de 2026'],
    ['2026-05-20', '20 de maio de 2026'],
    ['2026-06-30', '30 de junho de 2026'],
    ['2026-07-07', '7 de julho de 2026'],
    ['2026-08-15', '15 de agosto de 2026'],
    ['2026-09-15', '15 de setembro de 2026'],
    ['2026-10-31', '31 de outubro de 2026'],
    ['2026-11-15', '15 de novembro de 2026'],
    ['2026-12-31', '31 de dezembro de 2026'],
    ['2024-02-29', '29 de fevereiro de 2024'],
    ['2026-11-15T10:00:00.000Z', '15 de novembro de 2026'],
  ])('%s vira %j', (entrada, esperado) => {
    expect(formatarDataPorExtenso(entrada)).toBe(esperado);
  });

  test.each([[null], [undefined], [''], ['2026-02-30'], ['2025-02-29'], ['15/11/2026'], ['abc'], [12]])(
    'data inválida ou ausente (%p) vira vazio',
    (entrada) => {
      expect(formatarDataPorExtenso(entrada)).toBe('');
    }
  );

  test('não usa o dia da semana nem abreviações', () => {
    for (let mes = 1; mes <= 12; mes += 1) {
      const texto = formatarDataPorExtenso(`2026-${String(mes).padStart(2, '0')}-10`);
      expect(texto).toMatch(/^10 de [a-zç]+ de 2026$/);
      expect(texto).not.toMatch(/feira|domingo|sábado/i);
    }
  });

  test('dia e mês de uma casa não ganham zero à esquerda', () => {
    expect(formatarDataPorExtenso('2026-01-01')).toBe('1 de janeiro de 2026');
  });
});
