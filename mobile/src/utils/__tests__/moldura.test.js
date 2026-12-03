import { ESPACO_ABAIXO, ESPACO_ACIMA, LARGURA_MINIMA, calcularMoldura, caminhoDoEscurecimento } from '../moldura';

describe('calcularMoldura', () => {
  test('celular comum (402 x 620 de área): 3:4, centralizada na horizontal', () => {
    expect(calcularMoldura(402, 620)).toEqual({ largura: 255, altura: 340, esquerda: 74, topo: 99 });
  });

  test('tela baixa: a moldura encolhe para caber o aviso em cima e as dicas embaixo', () => {
    const area = 420;
    const m = calcularMoldura(375, area);

    expect(m.largura).toBeLessThan(Math.round(375 * 0.634));
    expect(m.topo).toBeGreaterThanOrEqual(ESPACO_ACIMA);
    expect(m.topo + m.altura + ESPACO_ABAIXO).toBeLessThanOrEqual(area);
  });

  test('área muito baixa não faz a moldura sumir: largura mínima', () => {
    expect(calcularMoldura(375, 200).largura).toBe(LARGURA_MINIMA);
  });

  test('tela larga (tablet): a largura passa de 420', () => {
    expect(calcularMoldura(1000, 1200).largura).toBe(420);
  });

  test.each([[0, 600], [300, 0], [-1, 600], [undefined, 600], [NaN, 600]])('área inválida (%p x %p) devolve null', (largura, altura) => {
    expect(calcularMoldura(largura, altura)).toBeNull();
  });

  test.each([[360, 520], [375, 560], [390, 640], [402, 700], [430, 760]])(
    'em %p x %p a moldura é 3:4, está dentro da área e deixa os espaços reservados',
    (largura, altura) => {
      const m = calcularMoldura(largura, altura);

      expect(m.altura / m.largura).toBeCloseTo(4 / 3, 1);
      expect(m.esquerda).toBeGreaterThanOrEqual(0);
      expect(m.esquerda + m.largura).toBeLessThanOrEqual(largura);
      expect(m.topo).toBeGreaterThanOrEqual(ESPACO_ACIMA);
      expect(m.topo + m.altura + ESPACO_ABAIXO).toBeLessThanOrEqual(altura);
    }
  );
});

describe('caminhoDoEscurecimento', () => {
  const buraco = { x: 74, y: 200, width: 255, height: 340 };

  test('desenha a tela inteira e o buraco arredondado, sem NaN', () => {
    const caminho = caminhoDoEscurecimento(402, 874, buraco);

    expect(caminho.startsWith('M0 0H402V874H0Z')).toBe(true);
    expect(caminho.match(/Z/g)).toHaveLength(2);
    expect(caminho).not.toMatch(/NaN|undefined/);
    expect(caminho.match(/A20 20/g)).toHaveLength(4);
  });

  test('o raio nunca passa de metade do menor lado do buraco', () => {
    const caminho = caminhoDoEscurecimento(402, 874, { x: 10, y: 10, width: 30, height: 100 });

    expect(caminho).toContain('A15 15');
    expect(caminho).not.toContain('A20 20');
  });
});
