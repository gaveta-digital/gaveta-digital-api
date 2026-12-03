import { resumoValido } from '../resumoApi';

const categoria = { categoriaId: 'c1', nome: 'Material', total: 145, quantidade: 2 };
const resumo = { mes: '2026-11', total: 274.8, quantidade: 4, porCategoria: [categoria] };

describe('resumoValido', () => {
  test('resumo completo', () => {
    expect(resumoValido(resumo)).toBe(true);
  });

  test('mês sem gastos: total e quantidade zero, sem categorias', () => {
    expect(resumoValido({ mes: '2026-12', total: 0, quantidade: 0, porCategoria: [] })).toBe(true);
  });

  test.each([
    ['sem mês', { ...resumo, mes: undefined }],
    ['mês fora do formato', { ...resumo, mes: 'novembro' }],
    ['mês com dia', { ...resumo, mes: '2026-11-15' }],
    ['total em texto', { ...resumo, total: '274.80' }],
    ['total NaN', { ...resumo, total: Number.NaN }],
    ['quantidade em texto', { ...resumo, quantidade: '4' }],
    ['categorias que não é lista', { ...resumo, porCategoria: {} }],
    ['categoria sem total', { ...resumo, porCategoria: [{ ...categoria, total: undefined }] }],
    ['categoria com total em texto', { ...resumo, porCategoria: [{ ...categoria, total: '145' }] }],
    ['categoria sem nome', { ...resumo, porCategoria: [{ ...categoria, nome: undefined }] }],
    ['categoria sem id', { ...resumo, porCategoria: [{ ...categoria, categoriaId: '' }] }],
    ['categoria nula', { ...resumo, porCategoria: [null] }],
    ['null', null],
    ['lista', []],
  ])('recusa: %s', (_descricao, dados) => {
    expect(resumoValido(dados)).toBe(false);
  });
});
