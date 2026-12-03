import { isCategoriaPadrao, mesmoNomeDeCategoria } from '../categorias';

describe('mesmoNomeDeCategoria', () => {
  test.each([
    ['Material', 'Material'],
    ['Material', '  Material  '],
    ['  Material ', 'Material'],
    ['Saúde & Lazer', 'Saúde & Lazer '],
  ])('%j e %j são o mesmo nome', (atual, novo) => {
    expect(mesmoNomeDeCategoria(atual, novo)).toBe(true);
  });

  test.each([
    ['Material', 'Materiais'],
    ['Material', 'material'],
    ['Material', 'Mat erial'],
    ['Material', ''],
    ['Material', '   '],
  ])('%j e %j são nomes diferentes', (atual, novo) => {
    expect(mesmoNomeDeCategoria(atual, novo)).toBe(false);
  });

  test.each([[null, 'a'], ['a', null], [undefined, undefined], [1, 1]])('valores que não são texto (%p, %p) nunca são "o mesmo"', (atual, novo) => {
    expect(mesmoNomeDeCategoria(atual, novo)).toBe(false);
  });
});

describe('isCategoriaPadrao', () => {
  test.each(['Outros', 'outros', '  OUTROS  ', 'Outros '])('%j é a categoria padrão', (nome) => {
    expect(isCategoriaPadrao(nome)).toBe(true);
  });

  test.each(['Outro', 'Outros 2', 'Alimentação', '', null, undefined])('%j não é a categoria padrão', (nome) => {
    expect(isCategoriaPadrao(nome)).toBe(false);
  });
});
