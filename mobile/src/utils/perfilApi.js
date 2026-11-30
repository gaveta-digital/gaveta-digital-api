import { MENSAGEM_FORMATO_INVALIDO, RespostaFormatoInvalidoError } from './resumoApi.js';

export { MENSAGEM_FORMATO_INVALIDO, RespostaFormatoInvalidoError };

function idValido(id) {
  return (
    (typeof id === 'number' && Number.isFinite(id))
    || (typeof id === 'string' && id.trim().length > 0)
  );
}

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

export function perfilValido(dados) {
  return Boolean(
    dados
    && typeof dados === 'object'
    && !Array.isArray(dados)
    && idValido(dados.id)
    && textoPreenchido(dados.nome)
    && textoPreenchido(dados.email)
  );
}

export function extrairPerfil(resposta) {
  const dados = resposta?.data?.data;

  if (!perfilValido(dados)) {
    throw new RespostaFormatoInvalidoError(MENSAGEM_FORMATO_INVALIDO);
  }

  return {
    id: dados.id,
    nome: dados.nome,
    email: dados.email,
  };
}
