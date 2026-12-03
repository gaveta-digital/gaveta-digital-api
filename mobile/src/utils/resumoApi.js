// Validação da resposta do resumo e do formato inesperado, compartilhada pela
// lista de comprovantes e pela tela Resumo do mês. As mensagens de erro de
// requisição vêm de mensagemDeErro (src/utils/erros.js), que segue a seção 8.
export const MENSAGEM_FORMATO_INVALIDO = 'Recebemos uma resposta inválida do servidor.';

// Sinaliza resposta com status OK, mas corpo fora do formato esperado — nunca
// tratado como lista ou mês sem gastos (seção 8 do documento de regras).
export class RespostaFormatoInvalidoError extends Error {}

function categoriaDoResumoValida(categoria) {
  return Boolean(
    categoria
    && typeof categoria.categoriaId === 'string'
    && categoria.categoriaId !== ''
    && typeof categoria.nome === 'string'
    && typeof categoria.total === 'number'
    && Number.isFinite(categoria.total)
    && typeof categoria.quantidade === 'number'
  );
}

// Além do total, da quantidade e do mês, cada categoria precisa ter id, nome e total
// numérico: uma categoria sem total virava "R$ NaN" na tela.
export function resumoValido(dados) {
  return Boolean(
    dados
    && typeof dados.mes === 'string'
    && /^\d{4}-\d{2}$/.test(dados.mes)
    && typeof dados.total === 'number'
    && Number.isFinite(dados.total)
    && typeof dados.quantidade === 'number'
    && Array.isArray(dados.porCategoria)
    && dados.porCategoria.every(categoriaDoResumoValida)
  );
}
