import { dataCurta, descreverComprovante } from '../listaComprovantes';

describe('dataCurta', () => {
  test.each([
    ['2026-01-05', '5 Jan 2026'], ['2026-02-03', '3 Fev 2026'], ['2026-03-10', '10 Mar 2026'],
    ['2026-04-01', '1 Abr 2026'], ['2026-05-20', '20 Mai 2026'], ['2026-06-30', '30 Jun 2026'],
    ['2026-07-07', '7 Jul 2026'], ['2026-08-15', '15 Ago 2026'], ['2026-09-15', '15 Set 2026'],
    ['2026-10-31', '31 Out 2026'], ['2026-11-15', '15 Nov 2026'], ['2026-12-25', '25 Dez 2026'],
    ['2024-02-29', '29 Fev 2024'], ['2026-11-15T10:00:00.000Z', '15 Nov 2026'],
  ])('%s vira %j', (entrada, esperado) => {
    expect(dataCurta(entrada)).toBe(esperado);
  });

  test.each([[null], [undefined], [''], ['2026-02-30'], ['15/11/2026'], ['abc'], [7]])('inválida (%p) vira vazio', (entrada) => {
    expect(dataCurta(entrada)).toBe('');
  });

  test('nenhum mês sai em inglês', () => {
    for (let mes = 1; mes <= 12; mes += 1) {
      expect(dataCurta(`2026-${String(mes).padStart(2, '0')}-15`)).not.toMatch(/Feb|Apr|May|Aug|Sep|Oct|Dec/);
    }
  });
});

describe('descreverComprovante', () => {
  const completo = { estabelecimento: 'Restaurante São Jorge', data: '2026-11-15', valor: 134.9, categoriaId: 'c1' };

  test('comprovante completo', () => {
    expect(descreverComprovante(completo, 'Alimentação')).toEqual({
      titulo: 'Restaurante São Jorge',
      data: '15 Nov 2026',
      valor: 'R$ 134,90',
      categoria: 'Alimentação',
      semNome: false,
      semData: false,
      semValor: false,
      semCategoria: false,
      rotuloAcessivel: 'Restaurante São Jorge, R$ 134,90, 15 de novembro de 2026, categoria Alimentação',
    });
  });

  test('sem nome, sem data e sem valor: textos neutros, sem culpar a IA', () => {
    const dados = descreverComprovante({ estabelecimento: null, data: null, valor: null }, 'Outros');

    expect(dados.titulo).toBe('Sem nome');
    expect(dados.data).toBe('Sem data');
    expect(dados.valor).toBe('Sem valor');
    expect([dados.semNome, dados.semData, dados.semValor]).toEqual([true, true, true]);
    expect(dados.rotuloAcessivel).toBe('Sem nome, sem valor, sem data, categoria Outros');
    expect(JSON.stringify(dados)).not.toMatch(/identificad/i);
  });

  test('nome só com espaços conta como sem nome', () => {
    expect(descreverComprovante({ ...completo, estabelecimento: '   ' }, 'Alimentação').semNome).toBe(true);
  });

  test('categoria que não está na lista vira "Sem categoria"', () => {
    const dados = descreverComprovante(completo, undefined);

    expect(dados.categoria).toBe('Sem categoria');
    expect(dados.semCategoria).toBe(true);
    expect(dados.rotuloAcessivel).toMatch('categoria Sem categoria');
  });

  test('valor zero é um valor (não "Sem valor")', () => {
    expect(descreverComprovante({ ...completo, valor: 0 }, 'A').semValor).toBe(false);
  });

  test('valor como texto numérico (decimal do Postgres)', () => {
    expect(descreverComprovante({ ...completo, valor: '42.50' }, 'A').valor).toBe('R$ 42,50');
  });

  test('item ausente não quebra', () => {
    expect(descreverComprovante(undefined, undefined).titulo).toBe('Sem nome');
  });
});
