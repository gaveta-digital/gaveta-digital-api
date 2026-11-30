// Regras do formulário do comprovante (REGRAS-DE-NEGOCIO, seções 3 e 8), usadas
// na Revisão logo após a leitura pela IA e, depois, na edição do Detalhe. O app
// valida antes de enviar para dar retorno imediato; a API continua sendo a fonte
// da verdade.
//
// O formulário trabalha com texto: `valor` é o que a pessoa digitou ("134,90") e
// `data` é "YYYY-MM-DD" ou "" quando vazia.
export const LIMITE_ESTABELECIMENTO = 150;
export const LIMITE_OBSERVACOES = 500;
export const VALOR_MAXIMO = 9999999.99;

// ---------------------------------------------------------------- datas

// Data de hoje no fuso America/Fortaleza, como a API: o app não deixa escolher um
// dia que a API ainda considera futuro, mesmo com o celular em outro fuso.
export function hojeEmFortaleza(agora = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(agora);
  const obter = (tipo) => partes.find((parte) => parte.type === tipo).value;

  return `${obter('year')}-${obter('month')}-${obter('day')}`;
}

// "YYYY-MM-DD" que existe no calendário (2026-02-30 não existe).
export function dataValida(texto) {
  if (typeof texto !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return false;
  }

  const [ano, mes, dia] = texto.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));

  return (
    data.getUTCFullYear() === ano
    && data.getUTCMonth() === mes - 1
    && data.getUTCDate() === dia
  );
}

// Date ao meio-dia no fuso do aparelho, para o seletor de data nunca cair no dia
// anterior por causa de fuso ou horário de verão.
export function textoParaDate(texto) {
  if (!dataValida(texto)) {
    return null;
  }

  const [ano, mes, dia] = texto.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12, 0, 0);
}

export function dateParaTexto(data) {
  if (!(data instanceof Date) || Number.isNaN(data.getTime())) {
    return '';
  }

  const ano = String(data.getFullYear()).padStart(4, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return `${ano}-${mes}-${dia}`;
}

// ---------------------------------------------------------------- valor

// Máscara do campo Valor, aplicada enquanto a pessoa digita ou cola. Regras:
// - a vírgula é sempre a separadora decimal (no máximo 2 casas);
// - o ponto é sempre separador de milhar: é tirado e reaplicado automaticamente
//   ("1200" aparece como "1.200"), então digitar o ponto não atrapalha;
// - até 7 dígitos antes da vírgula (teto de 9.999.999,99).
export function mascararValor(entrada) {
  if (typeof entrada !== 'string') {
    return '';
  }

  const texto = entrada.replace(/[^\d.,]/g, '');
  const temVirgula = texto.includes(',');
  const [parteInteira, ...resto] = texto.split(',');
  const inteiro = parteInteira.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7);
  const decimais = resto.join('').replace(/\D/g, '').slice(0, 2);

  let inteiroFormatado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (temVirgula && inteiroFormatado === '') {
    inteiroFormatado = '0';
  }

  return temVirgula ? `${inteiroFormatado},${decimais}` : inteiroFormatado;
}

// 134.9 -> "134,90" (com separador de milhar). Vazio quando não há valor.
export function valorParaTexto(valor) {
  if (valor === null || valor === undefined || valor === '') {
    return '';
  }

  const numero = Number(valor);

  return Number.isFinite(numero) ? mascararValor(numero.toFixed(2).replace('.', ',')) : '';
}

// "1.234,50" -> 1234.5; "" -> null (valor não informado); texto fora do formato ->
// NaN. Os pontos são de milhar e são ignorados; uma vírgula sobrando no fim
// ("10,") é ignorada.
export function textoParaValor(texto) {
  if (typeof texto !== 'string') {
    return null;
  }

  const limpo = texto.trim().replace(/\./g, '').replace(/,$/, '');

  if (limpo === '') {
    return null;
  }

  if (!/^\d+(,\d{1,2})?$/.test(limpo)) {
    return Number.NaN;
  }

  return Number(limpo.replace(',', '.'));
}

export function validarValorDigitado(texto) {
  const valor = textoParaValor(texto);

  if (valor === null) {
    return null;
  }

  if (Number.isNaN(valor)) {
    return /,\d{3,}$/.test(String(texto).trim())
      ? 'O valor deve ter no máximo duas casas decimais.'
      : 'Valor inválido.';
  }

  if (valor <= 0) {
    return 'O valor deve ser maior que zero.';
  }

  if (valor > VALOR_MAXIMO) {
    return 'O valor máximo é R$ 9.999.999,99.';
  }

  return null;
}

// ---------------------------------------------------------------- campos

function textoOuNull(valor) {
  const texto = typeof valor === 'string' ? valor.trim() : '';

  return texto === '' ? null : texto;
}

function dataOuNull(valor) {
  return valor ? String(valor).slice(0, 10) : null;
}

function numeroOuNull(valor) {
  if (valor === null || valor === undefined || valor === '') {
    return null;
  }

  const numero = Number(valor);

  return Number.isFinite(numero) ? numero : null;
}

// Comprovante da API -> valores do formulário (tudo texto).
export function valoresDoFormulario(comprovante) {
  return {
    estabelecimento: comprovante?.estabelecimento ?? '',
    data: dataOuNull(comprovante?.data) ?? '',
    valor: valorParaTexto(comprovante?.valor),
    categoriaId: comprovante?.categoriaId ?? '',
    observacoes: comprovante?.observacoes ?? '',
  };
}

// Erros por campo, na linha da seção 8: estabelecimento até 150 e observações até
// 500 caracteres (depois de tirar os espaços das pontas), data que existe e não é
// futura, valor maior que zero com até duas casas e até 9.999.999,99, e uma
// categoria escolhida (entre as do usuário, quando a lista é informada).
export function validarComprovante(valores, { hoje = hojeEmFortaleza(), categorias } = {}) {
  const erros = {};

  if ((textoOuNull(valores?.estabelecimento) ?? '').length > LIMITE_ESTABELECIMENTO) {
    erros.estabelecimento = `Estabelecimento deve ter no máximo ${LIMITE_ESTABELECIMENTO} caracteres.`;
  }

  const data = valores?.data;

  if (data) {
    if (!dataValida(data)) {
      erros.data = 'Data inválida.';
    } else if (data > hoje) {
      erros.data = 'A data não pode ser futura.';
    }
  }

  const erroValor = validarValorDigitado(valores?.valor);

  if (erroValor) {
    erros.valor = erroValor;
  }

  if (!valores?.categoriaId) {
    erros.categoriaId = 'Escolha uma categoria.';
  } else if (
    Array.isArray(categorias)
    && !categorias.some((categoria) => categoria.id === valores.categoriaId)
  ) {
    erros.categoriaId = 'Categoria inválida. Escolha uma das suas categorias.';
  }

  if ((textoOuNull(valores?.observacoes) ?? '').length > LIMITE_OBSERVACOES) {
    erros.observacoes = `Observações devem ter no máximo ${LIMITE_OBSERVACOES} caracteres.`;
  }

  return erros;
}

// Só os campos que mudaram em relação ao comprovante lido, já no formato da API
// (REGRAS-DE-NEGOCIO, seção 3, "Edição parcial"): espaços das pontas removidos,
// texto vazio vira null, valor vira número. Sem mudanças devolve {}.
export function montarAlteracoes(original, valores) {
  const antes = {
    estabelecimento: textoOuNull(original?.estabelecimento),
    data: dataOuNull(original?.data),
    valor: numeroOuNull(original?.valor),
    categoriaId: original?.categoriaId ?? null,
    observacoes: textoOuNull(original?.observacoes),
  };

  const valorDigitado = textoParaValor(valores?.valor);
  const depois = {
    estabelecimento: textoOuNull(valores?.estabelecimento),
    data: dataOuNull(valores?.data),
    valor: Number.isNaN(valorDigitado) ? antes.valor : valorDigitado,
    categoriaId: valores?.categoriaId || null,
    observacoes: textoOuNull(valores?.observacoes),
  };

  const alteracoes = {};

  Object.keys(depois).forEach((campo) => {
    const igual = campo === 'valor'
      ? (antes.valor === null || depois.valor === null
        ? antes.valor === depois.valor
        : Math.abs(antes.valor - depois.valor) < 0.005)
      : antes[campo] === depois[campo];

    if (!igual) {
      alteracoes[campo] = depois[campo];
    }
  });

  return alteracoes;
}

// Campos que a IA não leu (null no comprovante). Servem de base para o destaque.
export function camposNaoIdentificados(original) {
  return {
    estabelecimento: textoOuNull(original?.estabelecimento) === null,
    data: dataOuNull(original?.data) === null,
    valor: numeroOuNull(original?.valor) === null,
  };
}

// Campos que a IA não leu e que ainda estão vazios no formulário: recebem destaque
// para a pessoa completar. Quando ela preenche, o destaque some.
export function camposParaDestacar(original, valores) {
  const naoLidos = camposNaoIdentificados(original);

  return {
    estabelecimento: naoLidos.estabelecimento && textoOuNull(valores?.estabelecimento) === null,
    data: naoLidos.data && !valores?.data,
    valor: naoLidos.valor && textoParaValor(valores?.valor) === null,
  };
}

// A API devolve 400 com a mensagem do primeiro campo inválido. Como as regras do
// app espelham as da API isso não deveria acontecer, mas se acontecer a mensagem
// aparece junto do campo certo. Sem campo conhecido, vai para o aviso do topo.
export function campoDaMensagemDeComprovante(mensagem) {
  if (typeof mensagem !== 'string') return null;
  if (/estabelecimento/i.test(mensagem)) return 'estabelecimento';
  if (/observa/i.test(mensagem)) return 'observacoes';
  if (/categoria/i.test(mensagem)) return 'categoriaId';
  if (/\bvalor\b/i.test(mensagem)) return 'valor';
  if (/\bdata\b/i.test(mensagem)) return 'data';
  return null;
}
