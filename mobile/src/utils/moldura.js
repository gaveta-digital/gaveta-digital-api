// Geometria da moldura da câmera (proporção 3:4) dentro da área entre a barra do topo e a
// de baixo. Reserva espaço acima (o aviso da IA) e abaixo (instrução e dicas ou o aviso de
// erro), e encolhe a moldura em celulares de tela baixa para nada ficar de fora.
export const ESPACO_ACIMA = 48;
export const ESPACO_ABAIXO = 130;
export const LARGURA_MINIMA = 120;
export const RAIO_DA_MOLDURA = 20;

export function calcularMoldura(larguraDaArea, alturaDaArea) {
  if (!(larguraDaArea > 0) || !(alturaDaArea > 0)) return null;

  const larguraIdeal = Math.min(Math.round(larguraDaArea * 0.634), 420);
  const alturaDisponivel = Math.max(alturaDaArea - ESPACO_ACIMA - ESPACO_ABAIXO, 0);
  const largura = Math.max(Math.min(larguraIdeal, Math.floor((alturaDisponivel * 3) / 4)), LARGURA_MINIMA);
  const altura = Math.round((largura * 4) / 3);

  return {
    largura,
    altura,
    esquerda: Math.round((larguraDaArea - largura) / 2),
    topo: ESPACO_ACIMA + Math.max(Math.round((alturaDisponivel - altura) / 2), 0),
  };
}

// Caminho SVG de "tela inteira com um buraco arredondado": desenhado com preenchimento
// "evenodd", escurece tudo menos a moldura.
export function caminhoDoEscurecimento(largura, altura, buraco, raio = RAIO_DA_MOLDURA) {
  const { x, y, width, height } = buraco;
  const r = Math.min(raio, width / 2, height / 2);

  return [
    `M0 0H${largura}V${altura}H0Z`,
    `M${x + r} ${y}H${x + width - r}A${r} ${r} 0 0 1 ${x + width} ${y + r}`,
    `V${y + height - r}A${r} ${r} 0 0 1 ${x + width - r} ${y + height}`,
    `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + height - r}`,
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`,
  ].join('');
}
