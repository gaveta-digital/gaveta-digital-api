import { formatarDataCurta } from '../formatacao';

describe('formatarDataCurta', () => {
  test.each([
    ['2026-01-05', '5 Jan 2026'],
    ['2026-02-03', '3 Fev 2026'],
    ['2026-03-10', '10 Mar 2026'],
    ['2026-04-01', '1 Abr 2026'],
    ['2026-05-20', '20 Mai 2026'],
    ['2026-06-30', '30 Jun 2026'],
    ['2026-07-07', '7 Jul 2026'],
    ['2026-08-15', '15 Ago 2026'],
    ['2026-09-15', '15 Set 2026'],
    ['2026-10-31', '31 Out 2026'],
    ['2026-11-15', '15 Nov 2026'],
    ['2026-12-25', '25 Dez 2026'],
    ['2024-02-29', '29 Fev 2024'],
    ['2026-11-15T10:00:00.000Z', '15 Nov 2026'],
  ])('%s vira %j', (entrada, esperado) => {
    expect(formatarDataCurta(entrada)).toBe(esperado);
  });

  test.each([[null], [undefined], [''], ['2026-02-30'], ['2025-02-29'], ['15/11/2026'], ['abc'], [12]])(
    'data inválida ou ausente (%p) vira vazio',
    (entrada) => {
      expect(formatarDataCurta(entrada)).toBe('');
    }
  );

  test('nenhum mês sai em inglês', () => {
    const emIngles = ['Feb', 'Apr', 'May', 'Aug', 'Sep', 'Sept', 'Oct', 'Dec'];
    for (let mes = 1; mes <= 12; mes += 1) {
      const texto = formatarDataCurta(`2026-${String(mes).padStart(2, '0')}-15`);
      emIngles.forEach((ingles) => expect(texto).not.toContain(ingles));
    }
  });
});
