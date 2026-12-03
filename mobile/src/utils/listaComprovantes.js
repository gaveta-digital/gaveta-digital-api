import { formatarData, formatarDataPorExtenso, formatarMoeda } from './formatacao';

const MESES_ABREVIADOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// "2026-11-15" -> "15 Nov 2026" (mês abreviado em português). '' se a data não existe.
export function dataCurta(valor) {
  const numerica = formatarData(valor);

  if (!numerica) {
    return '';
  }

  const [dia, mes, ano] = numerica.split('/').map(Number);

  return `${dia} ${MESES_ABREVIADOS[mes - 1]} ${ano}`;
}

function textoOuNulo(valor) {
  const texto = typeof valor === 'string' ? valor.trim() : '';

  return texto === '' ? null : texto;
}

// Tudo o que um item da Lista mostra, já pronto: textos para a tela, indicação de dado
// faltando (para o texto ficar mais discreto) e a frase única que o leitor de tela lê.
// Dado que falta aparece como "Sem nome", "Sem data" ou "Sem valor": a pessoa pode ter
// apagado, então não se diz que a IA "não identificou".
export function descreverComprovante(comprovante, nomeCategoria) {
  const nome = textoOuNulo(comprovante?.estabelecimento);
  const data = dataCurta(comprovante?.data);
  const temValor = comprovante?.valor !== null && comprovante?.valor !== undefined && comprovante?.valor !== '';
  const valor = temValor ? formatarMoeda(comprovante.valor) : '';
  const categoria = textoOuNulo(nomeCategoria);

  const titulo = nome ?? 'Sem nome';
  const dataTexto = data || 'Sem data';
  const valorTexto = temValor ? valor : 'Sem valor';
  const categoriaTexto = categoria ?? 'Sem categoria';

  return {
    titulo,
    data: dataTexto,
    valor: valorTexto,
    categoria: categoriaTexto,
    semNome: nome === null,
    semData: data === '',
    semValor: !temValor,
    semCategoria: categoria === null,
    rotuloAcessivel: [
      titulo,
      temValor ? valor : 'sem valor',
      data ? formatarDataPorExtenso(comprovante.data) : 'sem data',
      `categoria ${categoriaTexto}`,
    ].join(', '),
  };
}
