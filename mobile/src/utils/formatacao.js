export function formatarMoeda(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return 'R$ 0,00';
  }

  return numero.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatarData(valor) {
  if (!valor) {
    return '';
  }

  const texto = String(valor).slice(0, 10);
  const partes = texto.split('-');

  if (partes.length !== 3) {
    return '';
  }

  const [ano, mes, dia] = partes;
  const data = new Date(`${ano}-${mes}-${dia}T12:00:00`);

  if (
    Number.isNaN(data.getTime())
    || data.getFullYear() !== Number(ano)
    || data.getMonth() + 1 !== Number(mes)
    || data.getDate() !== Number(dia)
  ) {
    return '';
  }

  return `${dia.padStart(2, '0')}/${mes.padStart(2, '0')}/${ano}`;
}

const DIAS_DA_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

// "2026-11-15" -> "Domingo, 15 de novembro de 2026". Fácil de ler de relance e sem
// abreviações. Devolve '' quando a data não existe.
export function formatarDataPorExtenso(valor) {
  const numerica = formatarData(valor);

  if (!numerica) {
    return '';
  }

  const [dia, mes, ano] = numerica.split('/').map(Number);
  const diaDaSemana = DIAS_DA_SEMANA[new Date(ano, mes - 1, dia, 12).getDay()];
  const texto = `${diaDaSemana}, ${dia} de ${MESES[mes - 1]} de ${ano}`;

  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function valorDigitadoParaNumero(valor) {
  if (typeof valor !== 'string' && typeof valor !== 'number') {
    return null;
  }

  const texto = String(valor).trim();

  if (!texto) {
    return null;
  }

  const normalizado = texto
    .replace(/\./g, '')
    .replace(',', '.');
  const numero = Number(normalizado);

  return Number.isFinite(numero) ? numero : null;
}

export function iniciaisNome(nome) {
  const partes = String(nome || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (partes.length === 0) {
    return '?';
  }

  return partes
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}
