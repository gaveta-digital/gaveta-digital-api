import { calcularFatias, calcularPercentual, calcularPercentuais } from '../resumoCalculos';

describe('calcularPercentual', () => {
  test.each([
    [145, 274.8, 53],
    [105.9, 274.8, 39],
    [23.9, 274.8, 9],
    [50, 100, 50],
  ])('%p de %p é %p%%', (categoria, total, esperado) => {
    expect(calcularPercentual(categoria, total)).toBe(esperado);
  });

  test.each([[0], [-5], [null], [undefined]])('total %p nunca divide: 0', (total) => {
    expect(calcularPercentual(10, total)).toBe(0);
  });
});

describe('calcularPercentuais', () => {
  const soma = (lista) => lista.reduce((s, item) => s + item.percentual, 0);

  test('o exemplo do Figma: 53%, 39% e 9% fecham em 100 (arredondados separados dariam 101)', () => {
    const categorias = [{ total: 145 }, { total: 105.9 }, { total: 23.9 }];
    const resultado = calcularPercentuais(categorias, 274.8);

    expect(resultado.map((r) => r.percentual)).toEqual([53, 38, 9]);
    expect(soma(resultado)).toBe(100);
  });

  test('três partes iguais somam 100, e não 99', () => {
    const resultado = calcularPercentuais([{ total: 10 }, { total: 10 }, { total: 10 }], 30);

    expect(soma(resultado)).toBe(100);
    expect(resultado.map((r) => r.percentual).sort()).toEqual([33, 33, 34]);
  });

  test('categoria inteira: 100%', () => {
    expect(calcularPercentuais([{ total: 80 }], 80)[0].percentual).toBe(100);
  });

  test('categoria com gasto mas menos de 1% do total: "menor que 1" e barra com largura mínima visível', () => {
    const resultado = calcularPercentuais([{ total: 999.9 }, { total: 0.1 }], 1000);

    expect(resultado[1].menorQueUm).toBe(true);
    expect(resultado[1].larguraDaBarra).toBe(2);
    expect(resultado[0].menorQueUm).toBe(false);
  });

  test('a largura da barra acompanha a porcentagem exata', () => {
    const resultado = calcularPercentuais([{ total: 25 }, { total: 75 }], 100);

    expect(resultado.map((r) => r.larguraDaBarra)).toEqual([25, 75]);
  });

  test.each([[0], [-1], [null], [undefined]])('total %p devolve tudo zerado', (total) => {
    const resultado = calcularPercentuais([{ total: 10 }, { total: 5 }], total);

    expect(resultado).toEqual([
      { percentual: 0, menorQueUm: false, larguraDaBarra: 0 },
      { percentual: 0, menorQueUm: false, larguraDaBarra: 0 },
    ]);
  });

  test('categoria sem total numérico não vira NaN', () => {
    const resultado = calcularPercentuais([{ total: undefined }, { total: 'x' }, { total: 50 }], 50);

    expect(resultado.every((r) => Number.isFinite(r.percentual) && Number.isFinite(r.larguraDaBarra))).toBe(true);
  });

  test('lista vazia ou inválida devolve lista vazia', () => {
    expect(calcularPercentuais([], 100)).toEqual([]);
    expect(calcularPercentuais(undefined, 100)).toEqual([]);
  });

  test('quando as categorias não fecham o total do mês, não reparte o que sobra', () => {
    const resultado = calcularPercentuais([{ total: 10 }], 100);

    expect(resultado[0].percentual).toBe(10);
  });
});

describe('calcularFatias', () => {
  const C = 100;

  test('uma categoria só ocupa o círculo inteiro, sem vão', () => {
    expect(calcularFatias([{ total: 50 }], C)).toEqual([{ comprimento: 100, deslocamento: 0 }]);
  });

  test('cada fatia tem a sua parte, com o vão entre elas, e começa onde a anterior acabou', () => {
    const [a, b] = calcularFatias([{ total: 75 }, { total: 25 }], C, 2);

    expect(a).toEqual({ comprimento: 73, deslocamento: 1 });
    expect(b).toEqual({ comprimento: 23, deslocamento: 76 });
  });

  test('as fatias fecham o círculo: a soma dos trechos mais os vãos dá a circunferência', () => {
    const fatias = calcularFatias([{ total: 145 }, { total: 105.9 }, { total: 23.9 }], 628, 3);
    const ultima = fatias[2];

    expect(ultima.deslocamento + ultima.comprimento + 1.5).toBeCloseTo(628, 5);
  });

  test('categoria sem gasto ocupa zero e não desloca as outras', () => {
    const [a, b, c] = calcularFatias([{ total: 60 }, { total: 0 }, { total: 40 }], C, 0);

    expect(b).toEqual({ comprimento: 0, deslocamento: 60 });
    expect(a.comprimento).toBe(60);
    expect(c).toEqual({ comprimento: 40, deslocamento: 60 });
  });

  test('fatia muito pequena não some (no mínimo 1)', () => {
    const [, b] = calcularFatias([{ total: 9999 }, { total: 1 }], C, 3);

    expect(b.comprimento).toBe(1);
  });

  test('sem nenhum gasto, tudo zerado; total inválido não vira NaN', () => {
    expect(calcularFatias([{ total: 0 }], C)).toEqual([{ comprimento: 0, deslocamento: 0 }]);
    expect(calcularFatias([{ total: 'x' }, { total: undefined }], C)).toEqual([
      { comprimento: 0, deslocamento: 0 },
      { comprimento: 0, deslocamento: 0 },
    ]);
    expect(calcularFatias(undefined, C)).toEqual([]);
  });
});
