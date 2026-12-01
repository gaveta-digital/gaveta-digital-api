import { formatarDataPorExtenso } from '../formatacao';

describe('formatarDataPorExtenso', () => {
  test.each([
    ['2026-01-05', 'Segunda-feira, 5 de janeiro de 2026'],
    ['2026-02-03', 'Terça-feira, 3 de fevereiro de 2026'],
    ['2026-03-10', 'Terça-feira, 10 de março de 2026'],
    ['2026-04-01', 'Quarta-feira, 1 de abril de 2026'],
    ['2026-05-20', 'Quarta-feira, 20 de maio de 2026'],
    ['2026-06-30', 'Terça-feira, 30 de junho de 2026'],
    ['2026-07-07', 'Terça-feira, 7 de julho de 2026'],
    ['2026-08-15', 'Sábado, 15 de agosto de 2026'],
    ['2026-09-15', 'Terça-feira, 15 de setembro de 2026'],
    ['2026-10-31', 'Sábado, 31 de outubro de 2026'],
    ['2026-11-15', 'Domingo, 15 de novembro de 2026'],
    ['2026-12-31', 'Quinta-feira, 31 de dezembro de 2026'],
    ['2024-02-29', 'Quinta-feira, 29 de fevereiro de 2024'],
    ['2026-11-15T10:00:00.000Z', 'Domingo, 15 de novembro de 2026'],
  ])('%s vira %j', (entrada, esperado) => {
    expect(formatarDataPorExtenso(entrada)).toBe(esperado);
  });

  test.each([[null], [undefined], [''], ['2026-02-30'], ['2025-02-29'], ['15/11/2026'], ['abc'], [12]])(
    'data inválida ou ausente (%p) vira vazio',
    (entrada) => {
      expect(formatarDataPorExtenso(entrada)).toBe('');
    }
  );

  test('o dia da semana não anda por causa do fuso (os testes rodam em UTC+14)', () => {
    expect(formatarDataPorExtenso('2026-01-01')).toBe('Quinta-feira, 1 de janeiro de 2026');
    expect(formatarDataPorExtenso('2026-12-31')).toBe('Quinta-feira, 31 de dezembro de 2026');
  });

  test('começa com letra maiúscula e não usa abreviações', () => {
    for (let mes = 1; mes <= 12; mes += 1) {
      const texto = formatarDataPorExtenso(`2026-${String(mes).padStart(2, '0')}-10`);
      expect(texto[0]).toBe(texto[0].toUpperCase());
      expect(texto).not.toMatch(/\b(Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez)\b/);
    }
  });
});
