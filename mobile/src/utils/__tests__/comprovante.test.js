import {
  camposNaoIdentificados,
  camposParaDestacar,
  campoDaMensagemDeComprovante,
  dataValida,
  dateParaTexto,
  hojeEmFortaleza,
  mascararValor,
  montarAlteracoes,
  textoParaDate,
  textoParaValor,
  validarComprovante,
  validarValorDigitado,
  valorParaTexto,
  valoresDoFormulario,
} from '../comprovante';

describe('hojeEmFortaleza', () => {
  test('usa o fuso America/Fortaleza (UTC-3), não o do aparelho', () => {
    // 01:00 UTC do dia 15 ainda é dia 14 em Fortaleza
    expect(hojeEmFortaleza(new Date('2026-11-15T01:00:00Z'))).toBe('2026-11-14');
    // 03:00 UTC já é dia 15 em Fortaleza
    expect(hojeEmFortaleza(new Date('2026-11-15T03:00:00Z'))).toBe('2026-11-15');
  });

  test('devolve no formato YYYY-MM-DD', () => {
    expect(hojeEmFortaleza()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('dataValida', () => {
  test.each(['2026-11-15', '2024-02-29', '2026-12-31', '2000-01-01'])('aceita %s', (data) => {
    expect(dataValida(data)).toBe(true);
  });

  test.each([
    ['dia que não existe', '2026-02-30'],
    ['29/02 em ano que não é bissexto', '2025-02-29'],
    ['mês 13', '2026-13-01'],
    ['formato brasileiro', '15/11/2026'],
    ['sem zero à esquerda', '2026-1-5'],
    ['com horário', '2026-11-15T10:00:00'],
    ['vazio', ''],
    ['null', null],
    ['número', 20261115],
  ])('recusa: %s', (_descricao, data) => {
    expect(dataValida(data)).toBe(false);
  });
});

describe('textoParaDate e dateParaTexto', () => {
  test('ida e volta não muda o dia (usa meio-dia, sem cair no dia anterior)', () => {
    ['2026-01-01', '2026-11-15', '2024-02-29', '2026-12-31'].forEach((texto) => {
      const data = textoParaDate(texto);
      expect(data.getHours()).toBe(12);
      expect(dateParaTexto(data)).toBe(texto);
    });
  });

  test('texto inválido vira null', () => {
    expect(textoParaDate('2026-02-30')).toBeNull();
    expect(textoParaDate('')).toBeNull();
  });

  test('dateParaTexto ignora o que não é data', () => {
    expect(dateParaTexto(new Date('invalida'))).toBe('');
    expect(dateParaTexto('2026-11-15')).toBe('');
    expect(dateParaTexto(null)).toBe('');
  });
});

describe('datas com o aparelho em um fuso bem diferente de UTC (os testes rodam em UTC+14)', () => {
  test('o fuso do teste é mesmo o forçado pelo globalSetup', () => {
    expect(new Date(2026, 0, 1, 12).getTimezoneOffset()).toBe(-840);
  });

  test.each(['2026-01-01', '2026-11-15', '2024-02-29', '2026-12-31', '2026-03-08'])(
    'o dia %s não anda para o dia anterior nem para o seguinte',
    (texto) => {
      expect(dateParaTexto(textoParaDate(texto))).toBe(texto);
    }
  );

  test('uma data escolhida no seletor de madrugada ou à noite continua no mesmo dia', () => {
    expect(dateParaTexto(new Date(2026, 10, 15, 23, 59))).toBe('2026-11-15');
    expect(dateParaTexto(new Date(2026, 10, 15, 0, 1))).toBe('2026-11-15');
    expect(dateParaTexto(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
  });
});

describe('mascararValor (vírgula decimal; ponto é separador de milhar, formatado sozinho)', () => {
  test.each([
    ['', ''],
    ['1', '1'],
    ['134', '134'],
    ['1200', '1.200'],
    ['1.200', '1.200'],
    ['134,9', '134,9'],
    ['134,90', '134,90'],
    ['134,905', '134,90'],
    ['1000,20', '1.000,20'],
    ['1.000,20', '1.000,20'],
    ['1.234,56', '1.234,56'],
    ['1.234.567,89', '1.234.567,89'],
    ['abc12x', '12'],
    ['R$ 150,50', '150,50'],
    ['-10', '10'],
    ['0', '0'],
    ['007', '7'],
    [',5', '0,5'],
    ['10,', '10,'],
    ['10,,5', '10,5'],
    ['1,2,3', '1,23'],
    ['10.', '10'],
    ['12345678', '1.234.567'],
    ['9999999,99', '9.999.999,99'],
    ['9.999.999,99', '9.999.999,99'],
  ])('%j vira %j', (entrada, esperado) => {
    expect(mascararValor(entrada)).toBe(esperado);
  });

  test.each([[null], [undefined], [12.5], [{}]])('valor que não é texto (%p) vira vazio', (valor) => {
    expect(mascararValor(valor)).toBe('');
  });

  test('digitar tecla a tecla, incluindo o ponto de milhar, chega em 1.200', () => {
    let campo = '';
    ['1', '.', '2', '0', '0'].forEach((tecla) => {
      campo = mascararValor(campo + tecla);
    });
    expect(campo).toBe('1.200');
  });

  test('um valor grande fica visível inteiro (não é cortado no meio)', () => {
    expect(mascararValor('1000,20')).toBe('1.000,20');
    expect(mascararValor('12345,6')).toBe('12.345,6');
  });

  test('depois das duas casas decimais, não entra mais nada', () => {
    expect(mascararValor('1.000,20200')).toBe('1.000,20');
  });

  test('é estável: aplicar a máscara de novo não muda o resultado', () => {
    ['1.234,56', '1200', ',5', '12345678', 'R$ 9.999.999,99', '0007,1', '1.000,2'].forEach((entrada) => {
      const uma = mascararValor(entrada);
      expect(mascararValor(uma)).toBe(uma);
    });
  });
});

describe('valorParaTexto', () => {
  test.each([
    [134.9, '134,90'],
    [134.90, '134,90'],
    [87.5, '87,50'],
    [10, '10,00'],
    ['42.5', '42,50'],
    [0.05, '0,05'],
    [9999999.99, '9.999.999,99'],
    [1234.5, '1.234,50'],
    [null, ''],
    [undefined, ''],
    ['', ''],
    ['abc', ''],
  ])('%p vira %j', (valor, esperado) => {
    expect(valorParaTexto(valor)).toBe(esperado);
  });
});

describe('textoParaValor', () => {
  test.each([
    ['134,90', 134.9],
    ['134,9', 134.9],
    ['134', 134],
    ['0,05', 0.05],
    ['10,', 10],
    ['  87,50  ', 87.5],
    ['9999999,99', 9999999.99],
  ])('%j vira %p', (texto, esperado) => {
    expect(textoParaValor(texto)).toBe(esperado);
  });

  test('pontos de milhar são ignorados', () => {
    expect(textoParaValor('1.200')).toBe(1200);
    expect(textoParaValor('1.234,56')).toBe(1234.56);
    expect(textoParaValor('1.000.000,5')).toBe(1000000.5);
  });

  test.each([[''], ['   '], [null], [undefined], [12]])('vazio ou sem texto (%p) vira null', (texto) => {
    expect(textoParaValor(texto)).toBeNull();
  });

  test.each([['abc'], ['1,234'], ['10,5,5'], ['-5'], ['R$ 5']])('fora do formato (%j) vira NaN', (texto) => {
    expect(Number.isNaN(textoParaValor(texto))).toBe(true);
  });
});

describe('validarValorDigitado', () => {
  test.each([[''], ['0,01'], ['150,50'], ['9999999,99'], ['10,'], ['1']])('aceita %j', (texto) => {
    expect(validarValorDigitado(texto)).toBeNull();
  });

  test.each([
    ['zero', '0', 'O valor deve ser maior que zero.'],
    ['zero com centavos', '0,00', 'O valor deve ser maior que zero.'],
    ['acima do teto', '10000000', 'O valor máximo é R$ 9.999.999,99.'],
    ['um centavo acima do teto', '9999999,995', 'O valor deve ter no máximo duas casas decimais.'],
    ['três casas decimais', '1,234', 'O valor deve ter no máximo duas casas decimais.'],
    ['letras', 'abc', 'Valor inválido.'],
    ['negativo', '-5', 'Valor inválido.'],
  ])('recusa: %s', (_descricao, texto, mensagem) => {
    expect(validarValorDigitado(texto)).toBe(mensagem);
  });
});

describe('validarComprovante', () => {
  const HOJE = '2026-11-15';
  const valido = {
    estabelecimento: 'Restaurante São Jorge',
    data: '2026-11-14',
    valor: '134,90',
    categoriaId: 'cat-1',
    observacoes: 'Almoço de equipe',
  };

  test('formulário válido não tem erros', () => {
    expect(validarComprovante(valido, { hoje: HOJE })).toEqual({});
  });

  test('campos que a IA não leu podem ficar vazios (só a categoria é obrigatória)', () => {
    expect(
      validarComprovante(
        { estabelecimento: '', data: '', valor: '', categoriaId: 'cat-1', observacoes: '' },
        { hoje: HOJE }
      )
    ).toEqual({});
  });

  describe('estabelecimento', () => {
    test('150 caracteres passam; 151 não', () => {
      expect(validarComprovante({ ...valido, estabelecimento: 'a'.repeat(150) }, { hoje: HOJE })).toEqual({});
      expect(validarComprovante({ ...valido, estabelecimento: 'a'.repeat(151) }, { hoje: HOJE })).toEqual({
        estabelecimento: 'Estabelecimento deve ter no máximo 150 caracteres.',
      });
    });

    test('os espaços das pontas não contam', () => {
      expect(validarComprovante({ ...valido, estabelecimento: `  ${'a'.repeat(150)}  ` }, { hoje: HOJE })).toEqual({});
    });
  });

  describe('data', () => {
    test('hoje passa, ontem passa, amanhã não', () => {
      expect(validarComprovante({ ...valido, data: '2026-11-15' }, { hoje: HOJE })).toEqual({});
      expect(validarComprovante({ ...valido, data: '2026-11-14' }, { hoje: HOJE })).toEqual({});
      expect(validarComprovante({ ...valido, data: '2026-11-16' }, { hoje: HOJE })).toEqual({
        data: 'A data não pode ser futura.',
      });
    });

    test('data que não existe no calendário', () => {
      expect(validarComprovante({ ...valido, data: '2026-02-30' }, { hoje: HOJE })).toEqual({ data: 'Data inválida.' });
    });

    test('sem informar o "hoje", usa o dia atual de Fortaleza', () => {
      expect(validarComprovante({ ...valido, data: '2999-01-01' })).toEqual({ data: 'A data não pode ser futura.' });
      expect(validarComprovante({ ...valido, data: '2000-01-01' })).toEqual({});
    });
  });

  describe('valor', () => {
    test.each([
      ['0', 'O valor deve ser maior que zero.'],
      ['10000000', 'O valor máximo é R$ 9.999.999,99.'],
      ['1,234', 'O valor deve ter no máximo duas casas decimais.'],
      ['abc', 'Valor inválido.'],
    ])('valor %j → erro', (valor, mensagem) => {
      expect(validarComprovante({ ...valido, valor }, { hoje: HOJE })).toEqual({ valor: mensagem });
    });
  });

  describe('categoria', () => {
    test('é obrigatória', () => {
      expect(validarComprovante({ ...valido, categoriaId: '' }, { hoje: HOJE })).toEqual({
        categoriaId: 'Escolha uma categoria.',
      });
    });

    test('com a lista do usuário, recusa uma categoria que não é dele', () => {
      const categorias = [{ id: 'cat-1', nome: 'Alimentação' }];
      expect(validarComprovante(valido, { hoje: HOJE, categorias })).toEqual({});
      expect(validarComprovante({ ...valido, categoriaId: 'cat-de-outro' }, { hoje: HOJE, categorias })).toEqual({
        categoriaId: 'Categoria inválida. Escolha uma das suas categorias.',
      });
    });
  });

  describe('observações', () => {
    test('500 caracteres passam; 501 não', () => {
      expect(validarComprovante({ ...valido, observacoes: 'a'.repeat(500) }, { hoje: HOJE })).toEqual({});
      expect(validarComprovante({ ...valido, observacoes: 'a'.repeat(501) }, { hoje: HOJE })).toEqual({
        observacoes: 'Observações devem ter no máximo 500 caracteres.',
      });
    });
  });

  test('vários erros de uma vez, um por campo', () => {
    expect(
      validarComprovante(
        { estabelecimento: 'a'.repeat(151), data: '2999-01-01', valor: '0', categoriaId: '', observacoes: 'a'.repeat(501) },
        { hoje: HOJE }
      )
    ).toEqual({
      estabelecimento: 'Estabelecimento deve ter no máximo 150 caracteres.',
      data: 'A data não pode ser futura.',
      valor: 'O valor deve ser maior que zero.',
      categoriaId: 'Escolha uma categoria.',
      observacoes: 'Observações devem ter no máximo 500 caracteres.',
    });
  });

  test('objeto ausente não quebra', () => {
    expect(validarComprovante(undefined, { hoje: HOJE })).toEqual({ categoriaId: 'Escolha uma categoria.' });
  });
});

describe('valoresDoFormulario', () => {
  test('comprovante lido por inteiro', () => {
    expect(
      valoresDoFormulario({
        id: '1',
        estabelecimento: 'Restaurante São Jorge',
        data: '2026-11-14',
        valor: 134.9,
        categoriaId: 'cat-1',
        observacoes: 'Almoço',
      })
    ).toEqual({
      estabelecimento: 'Restaurante São Jorge',
      data: '2026-11-14',
      valor: '134,90',
      categoriaId: 'cat-1',
      observacoes: 'Almoço',
    });
  });

  test('campos null viram vazio, e a data com horário perde o horário', () => {
    expect(
      valoresDoFormulario({ estabelecimento: null, data: '2026-11-14T00:00:00.000Z', valor: null, categoriaId: 'c', observacoes: null })
    ).toEqual({ estabelecimento: '', data: '2026-11-14', valor: '', categoriaId: 'c', observacoes: '' });
  });

  test('valor como texto (Postgres devolve decimal como string)', () => {
    expect(valoresDoFormulario({ valor: '42.50', categoriaId: 'c' }).valor).toBe('42,50');
  });

  test('sem comprovante não quebra', () => {
    expect(valoresDoFormulario(undefined)).toEqual({
      estabelecimento: '', data: '', valor: '', categoriaId: '', observacoes: '',
    });
  });
});

describe('montarAlteracoes (só o que mudou, no formato da API)', () => {
  const original = {
    estabelecimento: 'Restaurante São Jorge',
    data: '2026-11-14',
    valor: 134.9,
    categoriaId: 'cat-1',
    observacoes: null,
  };
  const iguais = valoresDoFormulario(original);

  test('nada mudou → {}', () => {
    expect(montarAlteracoes(original, iguais)).toEqual({});
  });

  test('só espaços a mais, ou o valor com outra forma de escrever, não contam como mudança', () => {
    expect(montarAlteracoes(original, { ...iguais, estabelecimento: '  Restaurante São Jorge  ' })).toEqual({});
    expect(montarAlteracoes(original, { ...iguais, valor: '134,9' })).toEqual({});
    expect(montarAlteracoes(original, { ...iguais, observacoes: '   ' })).toEqual({});
  });

  test.each([
    ['estabelecimento', { estabelecimento: 'Outro lugar' }, { estabelecimento: 'Outro lugar' }],
    ['estabelecimento com espaços', { estabelecimento: '  Outro lugar  ' }, { estabelecimento: 'Outro lugar' }],
    ['data', { data: '2026-11-10' }, { data: '2026-11-10' }],
    ['valor com vírgula vira número', { valor: '150,50' }, { valor: 150.5 }],
    ['categoria', { categoriaId: 'cat-2' }, { categoriaId: 'cat-2' }],
    ['observações com espaços', { observacoes: '  Almoço  ' }, { observacoes: 'Almoço' }],
  ])('muda só o campo: %s', (_descricao, mudanca, esperado) => {
    expect(montarAlteracoes(original, { ...iguais, ...mudanca })).toEqual(esperado);
  });

  test('vários campos juntos', () => {
    expect(
      montarAlteracoes(original, { ...iguais, valor: '10', data: '2026-11-01', categoriaId: 'cat-3' })
    ).toEqual({ valor: 10, data: '2026-11-01', categoriaId: 'cat-3' });
  });

  test('limpar um campo manda null (a API aceita null em estabelecimento, data e valor)', () => {
    expect(montarAlteracoes(original, { ...iguais, estabelecimento: '', data: '', valor: '' })).toEqual({
      estabelecimento: null,
      data: null,
      valor: null,
    });
  });

  test('preencher o que a IA não leu', () => {
    const naoLido = { ...original, estabelecimento: null, data: null, valor: null };
    expect(
      montarAlteracoes(naoLido, { estabelecimento: 'Padaria', data: '2026-11-14', valor: '8,50', categoriaId: 'cat-1', observacoes: '' })
    ).toEqual({ estabelecimento: 'Padaria', data: '2026-11-14', valor: 8.5 });
  });

  test('deixar vazio o que a IA não leu não é mudança', () => {
    const naoLido = { ...original, estabelecimento: null, data: null, valor: null };
    expect(montarAlteracoes(naoLido, valoresDoFormulario(naoLido))).toEqual({});
  });

  test('valor ainda em digitação inválida não vira alteração', () => {
    expect(montarAlteracoes(original, { ...iguais, valor: 'abc' })).toEqual({});
  });

  test('a categoria nunca vira null', () => {
    expect(montarAlteracoes(original, { ...iguais, categoriaId: '' })).toEqual({ categoriaId: null });
  });

  test('comprovante do Postgres, com valor como texto, compara certo', () => {
    expect(montarAlteracoes({ ...original, valor: '134.90' }, iguais)).toEqual({});
  });
});

describe('campos não identificados e destaque', () => {
  const lido = { estabelecimento: 'Padaria', data: '2026-11-14', valor: 8.5, categoriaId: 'c', observacoes: null };
  const naoLido = { estabelecimento: null, data: null, valor: null, categoriaId: 'c', observacoes: null };

  test('comprovante lido por inteiro: nada a destacar', () => {
    expect(camposNaoIdentificados(lido)).toEqual({ estabelecimento: false, data: false, valor: false });
    expect(camposParaDestacar(lido, valoresDoFormulario(lido))).toEqual({ estabelecimento: false, data: false, valor: false });
  });

  test('o que a IA não leu e continua vazio é destacado', () => {
    expect(camposNaoIdentificados(naoLido)).toEqual({ estabelecimento: true, data: true, valor: true });
    expect(camposParaDestacar(naoLido, valoresDoFormulario(naoLido))).toEqual({ estabelecimento: true, data: true, valor: true });
  });

  test('estabelecimento só com espaços conta como vazio', () => {
    expect(camposNaoIdentificados({ ...lido, estabelecimento: '   ' }).estabelecimento).toBe(true);
  });

  test('ao preencher, o destaque some', () => {
    expect(
      camposParaDestacar(naoLido, { estabelecimento: 'Padaria', data: '', valor: '', categoriaId: 'c', observacoes: '' })
    ).toEqual({ estabelecimento: false, data: true, valor: true });
    expect(
      camposParaDestacar(naoLido, { estabelecimento: '', data: '2026-11-14', valor: '8,50', categoriaId: 'c', observacoes: '' })
    ).toEqual({ estabelecimento: true, data: false, valor: false });
  });

  test('se a pessoa apagar o que a IA tinha lido, não destaca (a IA leu)', () => {
    expect(camposParaDestacar(lido, { estabelecimento: '', data: '', valor: '', categoriaId: 'c', observacoes: '' })).toEqual({
      estabelecimento: false, data: false, valor: false,
    });
  });
});

describe('campoDaMensagemDeComprovante', () => {
  test.each([
    ['O estabelecimento deve ter no máximo 150 caracteres.', 'estabelecimento'],
    ['Observações devem ter no máximo 500 caracteres.', 'observacoes'],
    ['A categoria informada não existe ou não pertence ao usuário.', 'categoriaId'],
    ['categoriaId deve identificar uma categoria válida.', 'categoriaId'],
    ['O valor deve ser maior que zero.', 'valor'],
    ['A data não pode ser futura.', 'data'],
  ])('%j → %s', (mensagem, campo) => {
    expect(campoDaMensagemDeComprovante(mensagem)).toBe(campo);
  });

  test.each([['Informe ao menos um campo.'], [''], [null], [undefined], [42]])('sem campo conhecido (%p) → null', (mensagem) => {
    expect(campoDaMensagemDeComprovante(mensagem)).toBeNull();
  });
});
