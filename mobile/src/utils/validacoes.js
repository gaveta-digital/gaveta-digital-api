// Formato de e-mail idêntico ao `.email()` do Zod 4 que a API usa (validarUsuario e
// validarLogin). A API aplica trim e toLowerCase antes de validar; o app faz o
// mesmo, então um e-mail só passa aqui se a API também o aceitar. Se a API trocar
// a regra, atualize esta expressão e os testes em __tests__/validacoes.test.js.
const FORMATO_EMAIL = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;

// E-mail sem espaços nas pontas e em minúsculas, como a API o guarda. A senha
// nunca passa por aqui: ela é enviada exatamente como foi digitada.
export function normalizarEmail(valor) {
  return typeof valor === 'string' ? valor.trim().toLowerCase() : valor;
}

// Nome igual ao atual, sem contar espaços nas pontas (maiúsculas e minúsculas contam).
// Usado para não chamar a API nem avisar de "sucesso" quando nada mudou.
export function mesmoNome(atual, novo) {
  if (typeof atual !== 'string' || typeof novo !== 'string') {
    return false;
  }

  return atual.trim() === novo.trim();
}

// Nome sem espaços nas pontas; os espaços internos são mantidos.
export function normalizarNome(valor) {
  return typeof valor === 'string' ? valor.trim() : valor;
}

// Máscara do campo "Nome completo", aplicada enquanto a pessoa digita ou cola:
// - troca o apóstrofo tipográfico do iOS (’ ‘ ´ `) pelo comum, que a API aceita;
// - tira o que não é letra, espaço, hífen, apóstrofo ou ponto (números, emoji);
// - junta espaços repetidos em um só e remove os do começo.
// Um espaço no fim é mantido, para dar para digitar o sobrenome em seguida.
export function mascararNomeCompleto(valor) {
  if (typeof valor !== 'string') {
    return '';
  }

  return valor
    .replace(/[\u2019\u2018\u00B4`]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{M} '.-]/gu, '')
    .replace(/ {2,}/g, ' ')
    .replace(/^ /, '')
    .slice(0, 100);
}

// Contagem só de letras de uma palavra (acentos combinados contam como uma letra).
function contarLetras(palavra) {
  return (palavra.match(/\p{L}/gu) || []).length;
}

// Nome completo: nome e sobrenome. É uma regra do app (a API só exige 2 a 100
// caracteres, ver REGRAS-DE-NEGOCIO seção 1). Aceita partículas no meio ("Ana de
// Souza", "João da Silva e Sá"), mas o primeiro e o último nome precisam de pelo
// menos 2 letras cada.
export function validarNomeCompleto(valor) {
  // Uma letra só: "Informe nome e sobrenome" ajuda mais que a regra "entre 2 e 100 caracteres".
  if (typeof valor === 'string' && /^\p{L}$/u.test(valor.trim())) {
    return 'Informe nome e sobrenome.';
  }

  const erroBase = validarNome(valor);

  if (erroBase) {
    return erroBase;
  }

  const palavras = valor.trim().split(/\s+/);

  if (palavras.length < 2) {
    return 'Informe nome e sobrenome.';
  }

  const primeira = palavras[0];
  const ultima = palavras[palavras.length - 1];

  if (contarLetras(primeira) < 2 || contarLetras(ultima) < 2) {
    return 'Nome e sobrenome precisam ter pelo menos 2 letras.';
  }

  return null;
}

function obrigatorio(valor, campo) {
  if (typeof valor !== 'string' || !valor.trim()) {
    return `${campo} é obrigatório.`;
  }

  return null;
}

export function validarNome(valor) {
  if (typeof valor !== 'string') {
    return 'Nome inválido.';
  }

  const nome = valor.trim();

  if (!nome) {
    return 'Nome é obrigatório.';
  }

  if (nome.length < 2 || nome.length > 100) {
    return 'Nome deve ter entre 2 e 100 caracteres.';
  }

  if (!/^[\p{L}\p{M} '.-]+$/u.test(nome)) {
    return 'Nome contém caracteres inválidos.';
  }

  if (!/\p{L}/u.test(nome)) {
    return 'Nome deve conter pelo menos uma letra.';
  }

  return null;
}

export function validarEmail(valor) {
  const erroObrigatorio = obrigatorio(valor, 'E-mail');

  if (erroObrigatorio) {
    return erroObrigatorio;
  }

  if (!FORMATO_EMAIL.test(normalizarEmail(valor))) {
    return 'E-mail inválido.';
  }

  return null;
}

// Requisitos da senha no cadastro (REGRAS-DE-NEGOCIO, seção 1). A tela mostra a lista
// enquanto a pessoa digita e `validarSenha` usa as mesmas regras, para os dois nunca divergirem.
export const REQUISITOS_DA_SENHA = [
  { id: 'tamanho', texto: '8 ou mais caracteres', atende: (valor) => valor.length >= 8 },
  { id: 'maiuscula', texto: 'Uma letra maiúscula', atende: (valor) => /[A-Z]/.test(valor) },
  { id: 'minuscula', texto: 'Uma letra minúscula', atende: (valor) => /[a-z]/.test(valor) },
  { id: 'numero', texto: 'Um número', atende: (valor) => /[0-9]/.test(valor) },
];

// Cada requisito com `ok` (a senha digitada atende?). Senha que não é texto não atende nenhum.
export function requisitosDaSenha(valor) {
  const senha = typeof valor === 'string' ? valor : '';

  return REQUISITOS_DA_SENHA.map(({ id, texto, atende }) => ({ id, texto, ok: atende(senha) }));
}

export function validarSenha(valor) {
  if (typeof valor !== 'string') {
    return 'Senha inválida.';
  }

  if (valor.length === 0) {
    return 'Senha é obrigatória.';
  }

  if (!REQUISITOS_DA_SENHA.every(({ atende }) => atende(valor))) {
    return 'Senha deve ter no mínimo 8 caracteres, maiúscula, minúscula e número.';
  }

  return null;
}

export function validarSenhaLogin(valor) {
  if (typeof valor !== 'string' || valor.length === 0) {
    return 'Senha é obrigatória.';
  }

  return null;
}

export function validarConfirmarSenha(senha, confirmarSenha) {
  if (typeof confirmarSenha !== 'string' || confirmarSenha.length === 0) {
    return 'Confirme sua senha.';
  }

  if (confirmarSenha !== senha) {
    return 'As senhas não conferem.';
  }

  return null;
}

function coletarErros(validadores) {
  const erros = {};

  for (const [campo, mensagem] of Object.entries(validadores)) {
    if (mensagem) {
      erros[campo] = mensagem;
    }
  }

  return erros;
}

export function validarCamposLogin(dados) {
  return coletarErros({
    email: validarEmail(dados?.email),
    senha: validarSenhaLogin(dados?.senha),
  });
}

export function validarCamposCadastro(dados) {
  return coletarErros({
    nome: validarNomeCompleto(dados?.nome),
    email: validarEmail(dados?.email),
    senha: validarSenha(dados?.senha),
    confirmarSenha: validarConfirmarSenha(dados?.senha, dados?.confirmarSenha),
  });
}

export function validarCategoria(valor) {
  const erroObrigatorio = obrigatorio(valor, 'Categoria');

  if (erroObrigatorio) {
    return erroObrigatorio;
  }

  const categoria = valor.trim();

  if (categoria.length > 50) {
    return 'Categoria deve ter no máximo 50 caracteres.';
  }

  if (!/\p{L}/u.test(categoria)) {
    return 'Categoria deve conter pelo menos uma letra.';
  }

  return null;
}

export function validarValor(valor) {
  if (valor === null || typeof valor === 'undefined') {
    return null;
  }

  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    return 'Valor inválido.';
  }

  if (valor <= 0 || valor > 9999999.99) {
    return 'Valor inválido.';
  }

  const texto = String(valor);
  const casasDecimais = texto.includes('.')
    ? texto.split('.')[1].length
    : 0;

  if (casasDecimais > 2) {
    return 'Valor deve ter no máximo duas casas decimais.';
  }

  return null;
}

export function validarObservacoes(valor) {
  if (valor === null || typeof valor === 'undefined') {
    return null;
  }

  if (typeof valor !== 'string') {
    return 'Observações devem ser um texto ou null.';
  }

  return null;
}

export function validarCadastro(dados) {
  const erroBasico = (
    validarNome(dados?.nome)
    || validarEmail(dados?.email)
    || validarSenha(dados?.senha)
  );

  if (erroBasico) {
    return erroBasico;
  }

  if (dados && 'confirmarSenha' in dados) {
    return validarConfirmarSenha(dados.senha, dados.confirmarSenha);
  }

  return null;
}
