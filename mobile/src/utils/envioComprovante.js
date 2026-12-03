import { mensagemDeErro } from './erros';

// Imagem reduzida antes do envio (issue #63): lado maior de ~1280 px, JPEG com
// qualidade 0,7. Menos bytes no envio e menos tokens consumidos pela IA.
export const LADO_MAIOR_PX = 1280;
export const QUALIDADE_JPEG = 0.7;

// Devolve o argumento de resize() para o lado maior ficar em LADO_MAIOR_PX, ou
// null quando a imagem já cabe (nunca amplia). Informar só um lado mantém a
// proporção.
export function calcularRedimensionamento(largura, altura) {
  if (!(largura > 0) || !(altura > 0)) return null;
  if (Math.max(largura, altura) <= LADO_MAIOR_PX) return null;
  return largura >= altura ? { width: LADO_MAIOR_PX } : { height: LADO_MAIOR_PX };
}

export const MENSAGEM_ENVIO_EM_ANDAMENTO = 'O envio anterior ainda está sendo processado. Aguarde um instante e tente de novo.';

// Código único de uma foto (UUID v4), enviado no cabeçalho Idempotency-Key. Repetir a MESMA
// chave ao tentar de novo faz a API devolver o comprovante já criado em vez de criar outro
// (a conexão pode cair depois de a API receber a foto, sem o app saber se deu certo).
// Usa o gerador do sistema quando existe; senão monta um UUID v4 com números aleatórios, o
// que basta aqui: a chave só precisa ser única por usuário, não secreta.
export function gerarChaveDeEnvio() {
  const sistema = globalThis.crypto;
  if (sistema && typeof sistema.randomUUID === 'function') return sistema.randomUUID();

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (letra) => {
    const sorteado = Math.floor(Math.random() * 16);
    return (letra === 'x' ? sorteado : (sorteado % 4) + 8).toString(16);
  });
}

// 422 (imagem ilegível) volta para a Captura com a mensagem; qualquer outra
// falha (503, 413, 415, 400, sem conexão...) fica na tela de Processando com a
// opção de tentar de novo. As mensagens vêm da tabela da seção 8 das regras.
// O 409 do envio (a tentativa repetida chegou enquanto a primeira ainda lia a foto) tem
// mensagem própria: sem isso apareceria a de "categoria duplicada".
export function classificarErroDeEnvio(erro) {
  if (erro?.response?.status === 409) {
    return { tipo: 'falha', mensagem: MENSAGEM_ENVIO_EM_ANDAMENTO };
  }

  return {
    tipo: erro?.response?.status === 422 ? 'ilegivel' : 'falha',
    mensagem: mensagemDeErro(erro),
  };
}

// 201 devolve { status, data: comprovante }; sem id não dá para abrir a Revisão
// e a resposta é tratada como fora do formato esperado.
export function idDoComprovanteCriado(resposta) {
  const id = resposta?.data?.data?.id;
  return typeof id === 'string' && id ? id : null;
}
