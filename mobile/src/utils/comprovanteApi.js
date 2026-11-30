import { MENSAGEM_FORMATO_INVALIDO, RespostaFormatoInvalidoError } from './resumoApi.js';

export { MENSAGEM_FORMATO_INVALIDO, RespostaFormatoInvalidoError };

function textoOuNulo(valor) {
  return valor === null || valor === undefined || typeof valor === 'string';
}

function valorOuNulo(valor) {
  return valor === null || valor === undefined || Number.isFinite(Number(valor));
}

// Resposta de GET /comprovantes/:id ({ status, data: comprovante }). Só o id e a
// categoria são obrigatórios: os demais campos podem ser null (a IA pode não ter
// lido). Resposta fora do formato nunca vira formulário em branco.
export function comprovanteValido(dados) {
  return Boolean(
    dados
    && typeof dados === 'object'
    && !Array.isArray(dados)
    && typeof dados.id === 'string'
    && dados.id.trim() !== ''
    && typeof dados.categoriaId === 'string'
    && dados.categoriaId.trim() !== ''
    && textoOuNulo(dados.estabelecimento)
    && textoOuNulo(dados.data)
    && textoOuNulo(dados.observacoes)
    && valorOuNulo(dados.valor)
  );
}

export function extrairComprovante(resposta) {
  const dados = resposta?.data?.data;

  if (!comprovanteValido(dados)) {
    throw new RespostaFormatoInvalidoError(MENSAGEM_FORMATO_INVALIDO);
  }

  return dados;
}

// Resposta de GET /categorias: lista de { id, nome } do usuário.
export function extrairCategorias(resposta) {
  const dados = resposta?.data;

  if (
    !Array.isArray(dados)
    || !dados.every((categoria) => (
      categoria
      && typeof categoria.id === 'string'
      && categoria.id !== ''
      && typeof categoria.nome === 'string'
    ))
  ) {
    throw new RespostaFormatoInvalidoError(MENSAGEM_FORMATO_INVALIDO);
  }

  return dados;
}
