import { iniciaisNome } from '../formatacao';
import {
  extrairPerfil,
  MENSAGEM_FORMATO_INVALIDO,
  perfilValido,
  RespostaFormatoInvalidoError,
} from '../perfilApi';

describe('perfilValido', () => {
  test('aceita perfil com id numérico, nome e e-mail preenchidos', () => {
    expect(perfilValido({ id: 1, nome: 'Carlos Mendes', email: 'carlos@email.com' })).toBe(true);
  });

  test('aceita perfil com id em string não vazia', () => {
    expect(perfilValido({ id: 'usr-123', nome: 'Ana', email: 'ana@email.com' })).toBe(true);
  });

  test.each([
    [null],
    [undefined],
    [[]],
    [{ nome: 'Ana', email: 'ana@email.com' }],
    [{ id: '', nome: 'Ana', email: 'ana@email.com' }],
    [{ id: '   ', nome: 'Ana', email: 'ana@email.com' }],
    [{ id: Number.NaN, nome: 'Ana', email: 'ana@email.com' }],
    [{ id: Number.POSITIVE_INFINITY, nome: 'Ana', email: 'ana@email.com' }],
    [{ id: 1, nome: '', email: 'ana@email.com' }],
    [{ id: 1, nome: '   ', email: 'ana@email.com' }],
    [{ id: 1, nome: 123, email: 'ana@email.com' }],
    [{ id: 1, nome: 'Ana', email: '' }],
    [{ id: 1, nome: 'Ana', email: '   ' }],
    [{ id: 1, nome: 'Ana', email: null }],
  ])('rejeita payload inválido %p', (dados) => {
    expect(perfilValido(dados)).toBe(false);
  });
});

describe('extrairPerfil', () => {
  test('retorna apenas id, nome e email quando a resposta é válida', () => {
    const resposta = {
      data: {
        status: 'sucesso',
        data: {
          id: 7,
          nome: 'Carlos Mendes',
          email: 'carlos@email.com',
          campoExtra: 'ignorar',
        },
      },
    };

    expect(extrairPerfil(resposta)).toEqual({
      id: 7,
      nome: 'Carlos Mendes',
      email: 'carlos@email.com',
    });
  });

  test.each([
    [undefined],
    [null],
    [{}],
    [{ data: {} }],
    [{ data: { data: null } }],
    [{ data: { data: { id: 1, nome: '', email: 'a@a.com' } } }],
  ])('lança RespostaFormatoInvalidoError para resposta inválida %p', (resposta) => {
    expect(() => extrairPerfil(resposta)).toThrow(RespostaFormatoInvalidoError);
    expect(() => extrairPerfil(resposta)).toThrow(MENSAGEM_FORMATO_INVALIDO);
  });
});

describe('iniciaisNome', () => {
  test.each([
    ['Carlos Mendes', 'CM'],
    ['Ana Paula Souza', 'AP'],
    ['Ana', 'A'],
    ['  joão   silva  ', 'JS'],
    ['', '?'],
    [null, '?'],
    ['   ', '?'],
  ])('%j → %j', (nome, esperado) => {
    expect(iniciaisNome(nome)).toBe(esperado);
  });
});
