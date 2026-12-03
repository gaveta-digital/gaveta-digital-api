// Participação percentual de uma categoria no total do resumo do mês.
// Total 0 (mês sem gastos) ou negativo nunca divide: retorna 0.
export function calcularPercentual(totalCategoria, totalMes) {
  if (!totalMes || totalMes <= 0) return 0;
  return Math.round((totalCategoria / totalMes) * 100);
}

// Porcentagens das categorias para mostrar na tela. Arredondar cada uma separado pode somar
// 99 ou 101 (33 + 33 + 33); aqui o resto vai para quem tem a maior parte decimal, e a soma
// fecha em 100. Também devolve:
// - `menorQueUm`: a categoria tem gasto, mas menos de 1% do total (aparece como "<1%");
// - `larguraDaBarra`: a largura da barra em % (no mínimo 2, para uma categoria pequena não
//   ficar com uma barra invisível).
// Total 0 ou negativo devolve tudo zerado.
export function calcularPercentuais(categorias, totalMes) {
  const lista = Array.isArray(categorias) ? categorias : [];

  if (!totalMes || totalMes <= 0) {
    return lista.map(() => ({ percentual: 0, menorQueUm: false, larguraDaBarra: 0 }));
  }

  const exatos = lista.map((categoria) => Math.max(0, (Number(categoria.total) || 0) / totalMes) * 100);
  const percentuais = exatos.map((valor) => Math.floor(valor));
  let faltam = 100 - percentuais.reduce((soma, valor) => soma + valor, 0);

  // Só reparte o que falta se os gastos das categorias fecham o total do mês.
  const somaExata = exatos.reduce((soma, valor) => soma + valor, 0);
  if (somaExata >= 99.5 && somaExata <= 100.5) {
    exatos
      .map((valor, indice) => ({ indice, resto: valor - Math.floor(valor) }))
      .sort((a, b) => b.resto - a.resto || a.indice - b.indice)
      .forEach(({ indice }) => {
        if (faltam > 0) {
          percentuais[indice] += 1;
          faltam -= 1;
        }
      });
  }

  return lista.map((_categoria, indice) => ({
    percentual: percentuais[indice],
    menorQueUm: exatos[indice] > 0 && exatos[indice] < 1,
    larguraDaBarra: exatos[indice] > 0 ? Math.max(exatos[indice], 2) : 0,
  }));
}

// Fatias da rosca: para cada categoria, o comprimento do traço e onde ele começa no
// círculo (tudo em unidades da circunferência). Cada fatia ocupa a parte dela do que as
// categorias somam, então a rosca sempre fecha o círculo. Com mais de uma fatia, `folga`
// deixa um vão entre elas; categoria sem gasto ocupa zero.
export function calcularFatias(categorias, circunferencia, folga = 3) {
  const lista = Array.isArray(categorias) ? categorias : [];
  const valores = lista.map((categoria) => Math.max(Number(categoria.total) || 0, 0));
  const soma = valores.reduce((s, valor) => s + valor, 0);

  if (!soma) return lista.map(() => ({ comprimento: 0, deslocamento: 0 }));

  const comVao = valores.filter((valor) => valor > 0).length > 1;
  let acumulado = 0;

  return valores.map((valor) => {
    const cheio = (valor / soma) * circunferencia;
    const fatia = {
      comprimento: valor > 0 && comVao ? Math.max(cheio - folga, 1) : cheio,
      deslocamento: acumulado + (valor > 0 && comVao ? folga / 2 : 0),
    };
    acumulado += cheio;
    return fatia;
  });
}
