// Nome igual ao atual, sem contar espaços nas pontas. Maiúsculas e minúsculas
// contam: trocar "material" por "Material" é uma alteração e vai para a API.
export function mesmoNomeDeCategoria(atual, novo) {
  if (typeof atual !== 'string' || typeof novo !== 'string') {
    return false;
  }

  return atual.trim() === novo.trim();
}
