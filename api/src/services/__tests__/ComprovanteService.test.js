jest.mock('../../models', () => ({
  Comprovante: {
    create: jest.fn(),
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
  Categoria: {
    findByPk: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
  },
}));

jest.mock('../iaService');
jest.mock('../ArmazenamentoService');
jest.mock('../UsoIAService');

const { Comprovante, Categoria } = require('../../models');
const iaService = require('../iaService');
const ArmazenamentoService = require('../ArmazenamentoService');
const UsoIAService = require('../UsoIAService');
const ComprovanteService = require('../ComprovanteService');

function dataDeHoje() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Fortaleza',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const obter = (tipo) => partes.find((parte) => parte.type === tipo).value;
  return `${obter('year')}-${obter('month')}-${obter('day')}`;
}

function mesAtual() {
  return dataDeHoje().slice(0, 7);
}

describe('ComprovanteService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('criar usa o usuário autenticado, valida a categoria global e retorna o comprovante', async () => {
    Categoria.findByPk.mockResolvedValueOnce({ id: 'categoria-1' });
    Comprovante.create.mockResolvedValueOnce({
      id: 'comprovante-1',
      estabelecimento: 'Mercado Central',
      data: '2026-09-14',
      valor: 42.5,
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'usuario-1',
    });

    const resultado = await ComprovanteService.criar('usuario-1', {
      estabelecimento: '  Mercado Central  ',
      data: '2026-09-14',
      valor: 42.5,
      categoriaId: ' categoria-1 ',
      imagemUrl: ' /interno/comprovante.jpg ',
    });

    expect(Categoria.findByPk).toHaveBeenCalledWith('categoria-1');
    expect(Comprovante.create).toHaveBeenCalledWith({
      estabelecimento: 'Mercado Central',
      data: '2026-09-14',
      valor: 42.5,
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'usuario-1',
    });
    expect(resultado).toEqual({
      id: 'comprovante-1',
      estabelecimento: 'Mercado Central',
      data: '2026-09-14',
      valor: 42.5,
      categoriaId: 'categoria-1',
      usuarioId: 'usuario-1',
    });
  });

  test('criar permite estabelecimento, data e valor nulos', async () => {
    Categoria.findByPk.mockResolvedValueOnce({ id: 'categoria-outros' });
    Comprovante.create.mockResolvedValueOnce({
      id: 'comprovante-1',
      estabelecimento: null,
      data: null,
      valor: null,
      categoriaId: 'categoria-outros',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'usuario-1',
    });

    await ComprovanteService.criar('usuario-1', {
      estabelecimento: null,
      data: null,
      valor: null,
      categoriaId: 'categoria-outros',
      imagemUrl: '/interno/comprovante.jpg',
    });

    expect(Comprovante.create).toHaveBeenCalledWith({
      estabelecimento: null,
      data: null,
      valor: null,
      categoriaId: 'categoria-outros',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'usuario-1',
    });
  });

  test('criar aceita observacoes com trim e normaliza vazio para null', async () => {
    Categoria.findByPk.mockResolvedValueOnce({ id: 'categoria-1' });
    Comprovante.create.mockResolvedValueOnce({
      id: 'comprovante-1',
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'usuario-1',
      observacoes: 'Compra de material',
    });

    await ComprovanteService.criar('usuario-1', {
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      observacoes: '  Compra de material  ',
    });

    expect(Comprovante.create).toHaveBeenCalledWith(
      expect.objectContaining({ observacoes: 'Compra de material' })
    );
  });

  test('criar normaliza observacoes vazia ou só espaços para null', async () => {
    Categoria.findByPk.mockResolvedValueOnce({ id: 'categoria-1' });
    Comprovante.create.mockResolvedValueOnce({
      id: 'comprovante-1',
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'usuario-1',
      observacoes: null,
    });

    await ComprovanteService.criar('usuario-1', {
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      observacoes: '   ',
    });

    expect(Comprovante.create).toHaveBeenCalledWith(
      expect.objectContaining({ observacoes: null })
    );
  });

  test('criar rejeita observacoes que não seja string ou null', async () => {
    await expect(
      ComprovanteService.criar('usuario-1', {
        categoriaId: 'categoria-1',
        imagemUrl: '/interno/comprovante.jpg',
        observacoes: 123,
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Observações deve ser uma string ou null.',
    });
    expect(Comprovante.create).not.toHaveBeenCalled();
  });

  test('criar rejeita observacoes com 501 caracteres com 400', async () => {
    await expect(
      ComprovanteService.criar('usuario-1', {
        categoriaId: 'categoria-1',
        imagemUrl: '/interno/comprovante.jpg',
        observacoes: 'A'.repeat(501),
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Observações deve ter no máximo 500 caracteres.',
    });
    expect(Comprovante.create).not.toHaveBeenCalled();
  });

  test('criar aceita observacoes com exatamente 500 caracteres', async () => {
    Categoria.findByPk.mockResolvedValueOnce({ id: 'categoria-1' });
    Comprovante.create.mockResolvedValueOnce({ id: 'comprovante-1' });

    await ComprovanteService.criar('usuario-1', {
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      observacoes: 'A'.repeat(500),
    });

    expect(Comprovante.create).toHaveBeenCalledWith(
      expect.objectContaining({ observacoes: 'A'.repeat(500) })
    );
  });

  test.each([
    ['imagem ausente', {
      categoriaId: 'categoria-1',
    }, 'imagemUrl é obrigatória e deve ser uma string válida.'],
    ['categoria ausente', {
      imagemUrl: '/interno/comprovante.jpg',
    }, 'categoriaId é obrigatório.'],
    ['estabelecimento longo', {
      estabelecimento: 'A'.repeat(151),
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
    }, 'Estabelecimento deve ter no máximo 150 caracteres.'],
    ['data futura', {
      data: '2999-01-01',
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
    }, 'Data deve ser válida, no formato YYYY-MM-DD, e não pode ser futura.'],
    ['valor inválido', {
      valor: 0,
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
    }, 'Valor deve ser um número maior que zero, de até 9999999.99 e com no máximo duas casas decimais.'],
    ['usuarioId enviado no corpo', {
      categoriaId: 'categoria-1',
      imagemUrl: '/interno/comprovante.jpg',
      usuarioId: 'outro-usuario',
    }, 'Só é permitido informar estabelecimento, data, valor, categoriaId, imagemUrl e observacoes.'],
  ])('criar rejeita %s com 400', async (_caso, body, mensagem) => {
    await expect(
      ComprovanteService.criar('usuario-1', body)
    ).rejects.toMatchObject({
      statusCode: 400,
      message: mensagem,
    });
    expect(Comprovante.create).not.toHaveBeenCalled();
  });

  test('criar rejeita categoria inexistente com 400', async () => {
    Categoria.findByPk.mockResolvedValueOnce(null);

    await expect(
      ComprovanteService.criar('usuario-1', {
        categoriaId: 'categoria-inexistente',
        imagemUrl: '/interno/comprovante.jpg',
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'A categoria informada não existe.',
    });
    expect(Comprovante.create).not.toHaveBeenCalled();
  });

  describe('obterImagem', () => {
    test('retorna caminho e mimetype quando comprovante e arquivo existem', async () => {
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'usuario-1',
        imagemUrl: 'uploads/foto.jpg',
      });
      ArmazenamentoService.obterArquivo.mockResolvedValueOnce({
        caminhoCompleto: '/abs/path/uploads/foto.jpg',
        mimeType: 'image/jpeg',
      });

      const resultado = await ComprovanteService.obterImagem('comprovante-1', 'usuario-1');

      expect(ArmazenamentoService.obterArquivo).toHaveBeenCalledWith('uploads/foto.jpg');
      expect(resultado).toEqual({
        caminhoCompleto: '/abs/path/uploads/foto.jpg',
        mimeType: 'image/jpeg',
      });
    });

    test('rejeita com 404 se o comprovante não existir', async () => {
      Comprovante.findByPk.mockResolvedValueOnce(null);

      await expect(
        ComprovanteService.obterImagem('inexistente', 'usuario-1')
      ).rejects.toMatchObject({ statusCode: 404 });

      expect(ArmazenamentoService.obterArquivo).not.toHaveBeenCalled();
    });

    test('rejeita com 403 se o comprovante pertencer a outro usuário', async () => {
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'outro-usuario',
        imagemUrl: 'uploads/foto.jpg',
      });

      await expect(
        ComprovanteService.obterImagem('comprovante-1', 'usuario-1')
      ).rejects.toMatchObject({ statusCode: 403 });

      expect(ArmazenamentoService.obterArquivo).not.toHaveBeenCalled();
    });

    test('rejeita com 404 se o arquivo físico não existir mais', async () => {
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'usuario-1',
        imagemUrl: 'uploads/removido.jpg',
      });
      ArmazenamentoService.obterArquivo.mockResolvedValueOnce(null);

      await expect(
        ComprovanteService.obterImagem('comprovante-1', 'usuario-1')
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Imagem do comprovante não encontrada.',
      });
    });
  });

  describe('criarComIA', () => {
    const categoriasDoUsuario = [
      { id: 'cat-material', nome: 'Material' },
      { id: 'cat-outros', nome: 'Outros' },
    ];
    const arquivo = {
      buffer: Buffer.from('imagem-fake'),
      mimetype: 'image/jpeg',
    };

    test('busca as categorias do usuário e envia apenas id/nome à IA', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: 'Mercado',
        data: '2026-09-14',
        valor: 10,
        categoriaId: 'cat-material',
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/arquivo.jpg');
      Comprovante.create.mockResolvedValueOnce({
        id: 'comprovante-1',
        estabelecimento: 'Mercado',
        data: '2026-09-14',
        valor: 10,
        categoriaId: 'cat-material',
        imagemUrl: 'uploads/arquivo.jpg',
        usuarioId: 'usuario-1',
      });

      await ComprovanteService.criarComIA('usuario-1', arquivo);

      expect(Categoria.findAll).toHaveBeenCalledWith({ where: { usuarioId: 'usuario-1' } });
      expect(iaService.analisarComprovante).toHaveBeenCalledWith(
        arquivo.buffer,
        arquivo.mimetype,
        [
          { id: 'cat-material', nome: 'Material' },
          { id: 'cat-outros', nome: 'Outros' },
        ],
        { tentativas: expect.any(Array) }
      );
    });

    describe('registro do uso da IA (seção 9)', () => {
      const tentativaDeSucesso = {
        modelo: 'modelo-a',
        tokensEntrada: 2000,
        tokensSaida: 65,
        tokensTotal: 2065,
        duracaoMs: 900,
        resultado: 'sucesso',
      };

      const analiseValida = {
        estabelecimento: 'Mercado',
        data: '2026-09-14',
        valor: 10,
        categoriaId: 'cat-material',
      };

      // simula o iaService: preenche o coletor que recebeu em opcoes.tentativas
      const iaQueRegistra = (tentativas, resultado) => async (...argumentos) => {
        argumentos[3].tentativas.push(...tentativas);
        if (resultado instanceof Error) throw resultado;
        return resultado;
      };

      test('grava as tentativas ligando o comprovante criado depois de salvá-lo', async () => {
        Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
        iaService.analisarComprovante.mockImplementationOnce(
          iaQueRegistra([tentativaDeSucesso], analiseValida)
        );
        ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/arquivo.jpg');
        Comprovante.create.mockResolvedValueOnce({ id: 'comprovante-9', usuarioId: 'usuario-1' });

        await ComprovanteService.criarComIA('usuario-1', arquivo);

        expect(UsoIAService.registrarTentativas).toHaveBeenCalledTimes(1);
        expect(UsoIAService.registrarTentativas).toHaveBeenCalledWith(
          'usuario-1',
          [tentativaDeSucesso],
          'comprovante-9'
        );
      });

      test('grava o uso mesmo quando a IA recusa a imagem (422), sem comprovante', async () => {
        const ilegivel = { ...tentativaDeSucesso, resultado: 'ilegivel' };
        const erro = Object.assign(new Error('ilegível'), { statusCode: 422 });
        Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
        iaService.analisarComprovante.mockImplementationOnce(iaQueRegistra([ilegivel], erro));

        await expect(ComprovanteService.criarComIA('usuario-1', arquivo)).rejects.toBe(erro);

        expect(UsoIAService.registrarTentativas).toHaveBeenCalledTimes(1);
        expect(UsoIAService.registrarTentativas).toHaveBeenCalledWith('usuario-1', [ilegivel]);
        expect(Comprovante.create).not.toHaveBeenCalled();
      });

      test('grava as tentativas que falharam antes do erro 503', async () => {
        const falha = { ...tentativaDeSucesso, tokensEntrada: 0, tokensSaida: 0, tokensTotal: 0, resultado: 'erro' };
        const erro = Object.assign(new Error('indisponível'), { statusCode: 503 });
        Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
        iaService.analisarComprovante.mockImplementationOnce(iaQueRegistra([falha, falha], erro));

        await expect(ComprovanteService.criarComIA('usuario-1', arquivo)).rejects.toBe(erro);

        expect(UsoIAService.registrarTentativas).toHaveBeenCalledWith('usuario-1', [falha, falha]);
      });

      test('grava o uso e apaga a imagem quando o banco falha ao salvar o comprovante', async () => {
        const erroDeBanco = new Error('falha no banco');
        Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
        iaService.analisarComprovante.mockImplementationOnce(
          iaQueRegistra([tentativaDeSucesso], analiseValida)
        );
        ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/orfa.jpg');
        Comprovante.create.mockRejectedValueOnce(erroDeBanco);

        await expect(ComprovanteService.criarComIA('usuario-1', arquivo)).rejects.toBe(erroDeBanco);

        expect(ArmazenamentoService.remover).toHaveBeenCalledWith('uploads/orfa.jpg');
        // o comprovante não existe: a tentativa fica sem vínculo
        expect(UsoIAService.registrarTentativas).toHaveBeenCalledWith('usuario-1', [tentativaDeSucesso]);
      });
    });

    test('salva a imagem e cria o comprovante com os dados extraídos pela IA', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: 'Mercado Central',
        data: '2026-09-14',
        valor: 42.5,
        categoriaId: 'cat-material',
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/comprovante-1.jpg');
      Comprovante.create.mockResolvedValueOnce({
        id: 'comprovante-1',
        estabelecimento: 'Mercado Central',
        data: '2026-09-14',
        valor: 42.5,
        categoriaId: 'cat-material',
        imagemUrl: 'uploads/comprovante-1.jpg',
        usuarioId: 'usuario-1',
      });

      const resultado = await ComprovanteService.criarComIA('usuario-1', arquivo);

      expect(ArmazenamentoService.salvar).toHaveBeenCalledWith(
        arquivo.buffer,
        arquivo.mimetype
      );
      expect(Comprovante.create).toHaveBeenCalledWith({
        estabelecimento: 'Mercado Central',
        data: '2026-09-14',
        valor: 42.5,
        categoriaId: 'cat-material',
        imagemUrl: 'uploads/comprovante-1.jpg',
        usuarioId: 'usuario-1',
      });
      expect(resultado.id).toBe('comprovante-1');
    });

    test('usa a categoria "Outros" quando a IA retorna categoriaId null', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: null,
        data: null,
        valor: null,
        categoriaId: null,
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/x.jpg');
      Comprovante.create.mockResolvedValueOnce({ id: 'comprovante-1' });

      await ComprovanteService.criarComIA('usuario-1', arquivo);

      expect(Comprovante.create).toHaveBeenCalledWith(
        expect.objectContaining({ categoriaId: 'cat-outros' })
      );
    });

    test('usa "Outros" quando a IA retorna um categoriaId que não pertence ao usuário', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: null,
        data: null,
        valor: null,
        categoriaId: 'categoria-de-outro-usuario',
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/x.jpg');
      Comprovante.create.mockResolvedValueOnce({ id: 'comprovante-1' });

      await ComprovanteService.criarComIA('usuario-1', arquivo);

      expect(Comprovante.create).toHaveBeenCalledWith(
        expect.objectContaining({ categoriaId: 'cat-outros' })
      );
    });

    test('normaliza data inválida retornada pela IA para null, sem bloquear a criação', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: 'Mercado',
        data: '2999-01-01',
        valor: 10,
        categoriaId: 'cat-material',
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/x.jpg');
      Comprovante.create.mockResolvedValueOnce({ id: 'comprovante-1' });

      await ComprovanteService.criarComIA('usuario-1', arquivo);

      expect(Comprovante.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: null, estabelecimento: 'Mercado' })
      );
    });

    test('normaliza valor inválido retornado pela IA para null, sem bloquear a criação', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: null,
        data: null,
        valor: -5,
        categoriaId: 'cat-material',
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/x.jpg');
      Comprovante.create.mockResolvedValueOnce({ id: 'comprovante-1' });

      await ComprovanteService.criarComIA('usuario-1', arquivo);

      expect(Comprovante.create).toHaveBeenCalledWith(
        expect.objectContaining({ valor: null })
      );
    });

    test('propaga o erro 422 de imagem ilegível sem salvar imagem nem comprovante', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      const erroIlegivel = Object.assign(new Error('Não foi possível ler o comprovante.'), {
        statusCode: 422,
      });
      iaService.analisarComprovante.mockRejectedValueOnce(erroIlegivel);

      await expect(
        ComprovanteService.criarComIA('usuario-1', arquivo)
      ).rejects.toMatchObject({ statusCode: 422 });

      expect(ArmazenamentoService.salvar).not.toHaveBeenCalled();
      expect(Comprovante.create).not.toHaveBeenCalled();
    });

    test('propaga o erro 503 de falha da IA sem salvar imagem nem comprovante', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      const erroIndisponivel = Object.assign(new Error('Serviço indisponível.'), {
        statusCode: 503,
      });
      iaService.analisarComprovante.mockRejectedValueOnce(erroIndisponivel);

      await expect(
        ComprovanteService.criarComIA('usuario-1', arquivo)
      ).rejects.toMatchObject({ statusCode: 503 });

      expect(ArmazenamentoService.salvar).not.toHaveBeenCalled();
      expect(Comprovante.create).not.toHaveBeenCalled();
    });

    test('remove a imagem salva se a criação do comprovante falhar no banco', async () => {
      Categoria.findAll.mockResolvedValueOnce(categoriasDoUsuario);
      iaService.analisarComprovante.mockResolvedValueOnce({
        estabelecimento: null,
        data: null,
        valor: null,
        categoriaId: 'cat-material',
      });
      ArmazenamentoService.salvar.mockResolvedValueOnce('uploads/orfa.jpg');
      Comprovante.create.mockRejectedValueOnce(new Error('falha no banco'));

      await expect(
        ComprovanteService.criarComIA('usuario-1', arquivo)
      ).rejects.toThrow('falha no banco');

      expect(ArmazenamentoService.remover).toHaveBeenCalledWith('uploads/orfa.jpg');
    });
  });

  test('listar consulta somente comprovantes do usuário autenticado', async () => {
    const comprovantes = [
      { id: 'comprovante-1', usuarioId: 'usuario-1', imagemUrl: '/interno/1.jpg' },
    ];
    Comprovante.findAll.mockResolvedValueOnce(comprovantes);

    const resultado = await ComprovanteService.listar('usuario-1');

    expect(Comprovante.findAll).toHaveBeenCalledWith({
      where: { usuarioId: 'usuario-1' },
      order: [['createdAt', 'DESC']],
      limit: 20,
      offset: 0,
    });
    expect(resultado).toEqual([
      { id: 'comprovante-1', usuarioId: 'usuario-1' },
    ]);
  });

  const CATEGORIA_ID_UUID = '11111111-1111-4111-8111-111111111111';
  const CATEGORIA_ID_UUID_OUTRO = '22222222-2222-4222-8222-222222222222';

  test('listar aplica categoriaId, busca e paginação combinados', async () => {
    Categoria.findOne.mockResolvedValueOnce({ id: CATEGORIA_ID_UUID, usuarioId: 'usuario-1' });
    Comprovante.findAll.mockResolvedValueOnce([
      { id: 'c1', estabelecimento: 'MERCADO UM', observacoes: null },
      { id: 'c2', estabelecimento: 'Padaria', observacoes: null },
      { id: 'c3', estabelecimento: 'Mercado Dois', observacoes: null },
      { id: 'c4', estabelecimento: null, observacoes: 'feira no mercado' },
      { id: 'c5', estabelecimento: 'Mercado Quatro', observacoes: null },
      { id: 'c6', estabelecimento: 'Mercado Cinco', observacoes: null },
    ]);

    const resultado = await ComprovanteService.listar('usuario-1', {
      categoriaId: CATEGORIA_ID_UUID,
      busca: '  Mercado  ',
      pagina: 2,
      limite: 2,
    });

    expect(Categoria.findOne).toHaveBeenCalledWith({
      where: { id: CATEGORIA_ID_UUID, usuarioId: 'usuario-1' },
    });
    // categoria e usuário vão para o banco; a busca e a paginação vêm depois
    expect(Comprovante.findAll).toHaveBeenCalledWith({
      where: { usuarioId: 'usuario-1', categoriaId: CATEGORIA_ID_UUID },
      order: [['createdAt', 'DESC']],
    });
    // filtrados: c1, c3, c4, c5, c6 → página 2 de 2 itens = c4 e c5
    expect(resultado.map((item) => item.id)).toEqual(['c4', 'c5']);
  });

  test('listar rejeita categoriaId de outro usuário (UUID válido, mas não encontrado) com 400', async () => {
    Categoria.findOne.mockResolvedValueOnce(null);

    await expect(
      ComprovanteService.listar('usuario-1', { categoriaId: CATEGORIA_ID_UUID_OUTRO })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(Comprovante.findAll).not.toHaveBeenCalled();
  });

  test.each([
    ['string fora do formato UUID', 'abc'],
    ['string fora do formato UUID', 'id-que-nao-existe'],
    ['string vazia', ''],
    ['string só com espaços', '   '],
  ])('listar rejeita categoriaId com %s ("%s") com 400 sem consultar o banco', async (_caso, categoriaId) => {
    await expect(
      ComprovanteService.listar('usuario-1', { categoriaId })
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(Categoria.findOne).not.toHaveBeenCalled();
    expect(Comprovante.findAll).not.toHaveBeenCalled();
  });

  test('listar rejeita busca com mais de 100 caracteres com 400', async () => {
    await expect(
      ComprovanteService.listar('usuario-1', { busca: 'A'.repeat(101) })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'busca deve ter no máximo 100 caracteres.',
    });
    expect(Comprovante.findAll).not.toHaveBeenCalled();
  });

  test('listar ignora busca vazia (só espaços)', async () => {
    Comprovante.findAll.mockResolvedValueOnce([]);

    await ComprovanteService.listar('usuario-1', { busca: '   ' });

    expect(Comprovante.findAll).toHaveBeenCalledWith({
      where: { usuarioId: 'usuario-1' },
      order: [['createdAt', 'DESC']],
      limit: 20,
      offset: 0,
    });
  });

  describe('resumo', () => {
    test('soma total, quantidade e agrupa por categoria, maior soma primeiro', async () => {
      const mes = mesAtual();
      Comprovante.findAll.mockResolvedValueOnce([
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: 100,
          data: `${mes}-05`,
        },
        {
          categoriaId: 'cat-alimentacao',
          categoria: { nome: 'Alimentação' },
          valor: 295.5,
          data: `${mes}-10`,
        },
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: 50,
          data: `${mes}-20`,
        },
      ]);

      const resultado = await ComprovanteService.resumo('usuario-1', {});

      expect(resultado.mes).toBe(mes);
      expect(resultado.total).toBe(445.5);
      expect(resultado.quantidade).toBe(3);
      expect(resultado.porCategoria).toEqual([
        { categoriaId: 'cat-alimentacao', nome: 'Alimentação', total: 295.5, quantidade: 1 },
        { categoriaId: 'cat-material', nome: 'Material', total: 150, quantidade: 2 },
      ]);
    });

    test('soma valor vindo como string, como o Postgres devolve DECIMAL', async () => {
      const mes = mesAtual();
      Comprovante.findAll.mockResolvedValueOnce([
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: '10.50',
          data: `${mes}-05`,
        },
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: '5.25',
          data: `${mes}-10`,
        },
      ]);

      const resultado = await ComprovanteService.resumo('usuario-1', {});

      expect(resultado.total).toBe(15.75);
      expect(resultado.porCategoria).toEqual([
        { categoriaId: 'cat-material', nome: 'Material', total: 15.75, quantidade: 2 },
      ]);
    });

    test('valor null conta na quantidade mas não soma no total', async () => {
      const mes = mesAtual();
      Comprovante.findAll.mockResolvedValueOnce([
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: null,
          data: `${mes}-05`,
        },
      ]);

      const resultado = await ComprovanteService.resumo('usuario-1', {});

      expect(resultado.total).toBe(0);
      expect(resultado.quantidade).toBe(1);
      expect(resultado.porCategoria).toEqual([
        { categoriaId: 'cat-material', nome: 'Material', total: 0, quantidade: 1 },
      ]);
    });

    test('comprovante sem data usa o mês de cadastro (createdAt) em Fortaleza', async () => {
      const mes = mesAtual();
      Comprovante.findAll.mockResolvedValueOnce([
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: 10,
          data: null,
          createdAt: new Date(),
        },
      ]);

      const resultado = await ComprovanteService.resumo('usuario-1', {});

      expect(resultado.mes).toBe(mes);
      expect(resultado.quantidade).toBe(1);
      expect(resultado.total).toBe(10);
    });

    describe('borda de fuso (America/Fortaleza) com createdAt fixo', () => {
      beforeEach(() => {
        jest.useFakeTimers({
          doNotFake: [
            'nextTick', 'setImmediate', 'setTimeout', 'clearTimeout',
            'setInterval', 'clearInterval', 'queueMicrotask', 'hrtime',
          ],
        });
        // fixa "agora" bem depois dos meses testados, só pra "mes" não ser
        // considerado futuro independente de quando o teste for executado
        jest.setSystemTime(new Date('2027-01-15T12:00:00.000Z'));
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      test('createdAt 2026-12-01T02:30:00Z (23:30 de 30/11 em Fortaleza) entra em 2026-11, não em 2026-12 (UTC)', async () => {
        const comprovante = {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: 10,
          data: null,
          createdAt: new Date('2026-12-01T02:30:00.000Z'),
        };

        Comprovante.findAll.mockResolvedValueOnce([comprovante]);
        const resumoNovembro = await ComprovanteService.resumo('usuario-1', { mes: '2026-11' });
        expect(resumoNovembro.quantidade).toBe(1);
        expect(resumoNovembro.total).toBe(10);

        Comprovante.findAll.mockResolvedValueOnce([comprovante]);
        const resumoDezembro = await ComprovanteService.resumo('usuario-1', { mes: '2026-12' });
        expect(resumoDezembro.quantidade).toBe(0);
        expect(resumoDezembro.total).toBe(0);
      });

      test('createdAt 2026-11-01T02:30:00Z (23:30 de 31/10 em Fortaleza) entra em 2026-10, não em 2026-11 (UTC)', async () => {
        const comprovante = {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: 10,
          data: null,
          createdAt: new Date('2026-11-01T02:30:00.000Z'),
        };

        Comprovante.findAll.mockResolvedValueOnce([comprovante]);
        const resumoOutubro = await ComprovanteService.resumo('usuario-1', { mes: '2026-10' });
        expect(resumoOutubro.quantidade).toBe(1);
        expect(resumoOutubro.total).toBe(10);

        Comprovante.findAll.mockResolvedValueOnce([comprovante]);
        const resumoNovembro = await ComprovanteService.resumo('usuario-1', { mes: '2026-11' });
        expect(resumoNovembro.quantidade).toBe(0);
        expect(resumoNovembro.total).toBe(0);
      });
    });

    test('mês sem comprovantes retorna zeros e porCategoria vazia', async () => {
      Comprovante.findAll.mockResolvedValueOnce([
        {
          categoriaId: 'cat-material',
          categoria: { nome: 'Material' },
          valor: 10,
          data: '2020-01-10',
        },
      ]);

      const resultado = await ComprovanteService.resumo('usuario-1', { mes: '2020-02' });

      expect(resultado).toEqual({
        mes: '2020-02',
        total: 0,
        quantidade: 0,
        porCategoria: [],
      });
    });

    test('sem o parâmetro mes usa o mês atual', async () => {
      Comprovante.findAll.mockResolvedValueOnce([]);

      const resultado = await ComprovanteService.resumo('usuario-1', {});

      expect(resultado.mes).toBe(mesAtual());
    });

    test.each([
      ['formato inválido', '2026/09'],
      ['mês inexistente', '2026-13'],
    ])('rejeita mes com %s com 400', async (_caso, mes) => {
      await expect(
        ComprovanteService.resumo('usuario-1', { mes })
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(Comprovante.findAll).not.toHaveBeenCalled();
    });

    test('rejeita mês futuro com 400', async () => {
      await expect(
        ComprovanteService.resumo('usuario-1', { mes: '2999-01' })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'mes não pode ser futuro.',
      });
      expect(Comprovante.findAll).not.toHaveBeenCalled();
    });
  });

  test('detalhar comprovante de outro usuário rejeita com 403', async () => {
    Comprovante.findByPk.mockResolvedValueOnce({
      id: 'comprovante-1',
      usuarioId: 'outro-usuario',
    });

    await expect(
      ComprovanteService.detalhar('comprovante-1', 'usuario-1')
    ).rejects.toMatchObject({
      statusCode: 403,
      message: 'Você não tem permissão para acessar este comprovante.',
    });
  });

  test('editar comprovante inexistente rejeita com 404 sem alterar dados', async () => {
    Comprovante.findByPk.mockResolvedValueOnce(null);

    await expect(
      ComprovanteService.editar('inexistente', 'usuario-1', { valor: 10.5 })
    ).rejects.toMatchObject({
      statusCode: 404,
      message: 'Comprovante não encontrado.',
    });
    expect(Categoria.findByPk).not.toHaveBeenCalled();
    expect(Categoria.findOne).not.toHaveBeenCalled();
  });

  describe('editar — categoria precisa ser do próprio usuário', () => {
    const CATEGORIA_NOVA = '4c1a9a3e-6b0e-4c52-9d6e-2f4f0a3c7b11';

    function comprovanteDoUsuario() {
      return {
        id: 'comprovante-1',
        usuarioId: 'usuario-1',
        categoriaId: 'categoria-antiga',
        valor: 10,
        update: jest.fn(async function atualizar(dados) {
          Object.assign(this, dados);
        }),
      };
    }

    test('aceita categoria do próprio usuário e a procura por id E usuarioId', async () => {
      const comprovante = comprovanteDoUsuario();
      Comprovante.findByPk.mockResolvedValueOnce(comprovante);
      Categoria.findOne.mockResolvedValueOnce({ id: CATEGORIA_NOVA, usuarioId: 'usuario-1' });

      const resultado = await ComprovanteService.editar('comprovante-1', 'usuario-1', {
        categoriaId: ` ${CATEGORIA_NOVA} `,
      });

      expect(Categoria.findOne).toHaveBeenCalledWith({
        where: { id: CATEGORIA_NOVA, usuarioId: 'usuario-1' },
      });
      expect(Categoria.findByPk).not.toHaveBeenCalled();
      expect(comprovante.update).toHaveBeenCalledWith({ categoriaId: CATEGORIA_NOVA });
      expect(resultado.categoriaId).toBe(CATEGORIA_NOVA);
    });

    test('categoria de outro usuário (ou inexistente) → 400, sem alterar nada, nem os outros campos', async () => {
      const comprovante = comprovanteDoUsuario();
      Comprovante.findByPk.mockResolvedValueOnce(comprovante);
      Categoria.findOne.mockResolvedValueOnce(null);

      await expect(
        ComprovanteService.editar('comprovante-1', 'usuario-1', {
          valor: 99,
          categoriaId: CATEGORIA_NOVA,
        })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'A categoria informada não existe ou não pertence ao usuário.',
      });

      expect(comprovante.update).not.toHaveBeenCalled();
      expect(comprovante.valor).toBe(10);
      expect(comprovante.categoriaId).toBe('categoria-antiga');
    });

    test.each([
      ['texto que não é UUID', 'categoria-1'],
      ['UUID com um caractere a mais', `${CATEGORIA_NOVA}0`],
      ['número', 123],
      ['string vazia', ''],
    ])('categoriaId inválido (%s) → 400 sem consultar o banco', async (_descricao, categoriaId) => {
      const comprovante = comprovanteDoUsuario();
      Comprovante.findByPk.mockResolvedValueOnce(comprovante);

      await expect(
        ComprovanteService.editar('comprovante-1', 'usuario-1', { categoriaId })
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(Categoria.findOne).not.toHaveBeenCalled();
      expect(Categoria.findByPk).not.toHaveBeenCalled();
      expect(comprovante.update).not.toHaveBeenCalled();
    });

    test('editar sem categoriaId não consulta categoria', async () => {
      const comprovante = comprovanteDoUsuario();
      Comprovante.findByPk.mockResolvedValueOnce(comprovante);

      await ComprovanteService.editar('comprovante-1', 'usuario-1', { valor: 20 });

      expect(Categoria.findOne).not.toHaveBeenCalled();
      expect(comprovante.update).toHaveBeenCalledWith({ valor: 20 });
    });
  });

  test('editar atualiza observacoes com trim', async () => {
    const comprovante = {
      id: 'comprovante-1',
      usuarioId: 'usuario-1',
      observacoes: null,
      update: jest.fn(async function atualizar(dados) {
        Object.assign(this, dados);
      }),
    };
    Comprovante.findByPk.mockResolvedValueOnce(comprovante);

    const resultado = await ComprovanteService.editar(
      'comprovante-1',
      'usuario-1',
      { observacoes: '  nova observação  ' }
    );

    expect(comprovante.update).toHaveBeenCalledWith({
      observacoes: 'nova observação',
    });
    expect(resultado.observacoes).toBe('nova observação');
  });

  test('editar rejeita observacoes com 501 caracteres com 400, sem aplicar alterações', async () => {
    const comprovante = {
      id: 'comprovante-1',
      usuarioId: 'usuario-1',
      observacoes: 'antiga',
      update: jest.fn(),
    };
    Comprovante.findByPk.mockResolvedValueOnce(comprovante);

    await expect(
      ComprovanteService.editar('comprovante-1', 'usuario-1', {
        observacoes: 'A'.repeat(501),
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Observações deve ter no máximo 500 caracteres.',
    });
    expect(comprovante.update).not.toHaveBeenCalled();
  });

  test('editar limpa observacoes enviando null', async () => {
    const comprovante = {
      id: 'comprovante-1',
      usuarioId: 'usuario-1',
      observacoes: 'antiga',
      update: jest.fn(async function atualizar(dados) {
        Object.assign(this, dados);
      }),
    };
    Comprovante.findByPk.mockResolvedValueOnce(comprovante);

    const resultado = await ComprovanteService.editar(
      'comprovante-1',
      'usuario-1',
      { observacoes: null }
    );

    expect(comprovante.update).toHaveBeenCalledWith({
      observacoes: null,
    });
    expect(resultado.observacoes).toBeNull();
  });

  describe('excluir', () => {
    test('apaga o registro e depois a imagem do disco', async () => {
      const ordem = [];
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'usuario-1',
        imagemUrl: 'uploads/foto.jpg',
        destroy: jest.fn(async () => ordem.push('registro')),
      });
      ArmazenamentoService.remover.mockImplementationOnce(async () => ordem.push('imagem'));

      await ComprovanteService.excluir('comprovante-1', 'usuario-1');

      expect(ArmazenamentoService.remover).toHaveBeenCalledWith('uploads/foto.jpg');
      expect(ordem).toEqual(['registro', 'imagem']);
    });

    test('não apaga a imagem se o registro não puder ser excluído', async () => {
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'usuario-1',
        imagemUrl: 'uploads/foto.jpg',
        destroy: jest.fn().mockRejectedValueOnce(new Error('falha no banco')),
      });

      await expect(
        ComprovanteService.excluir('comprovante-1', 'usuario-1')
      ).rejects.toThrow('falha no banco');

      expect(ArmazenamentoService.remover).not.toHaveBeenCalled();
    });

    test('não apaga a imagem de comprovante de outro usuário (403)', async () => {
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'outro-usuario',
        imagemUrl: 'uploads/foto.jpg',
        destroy: jest.fn(),
      });

      await expect(
        ComprovanteService.excluir('comprovante-1', 'usuario-1')
      ).rejects.toMatchObject({ statusCode: 403 });

      expect(ArmazenamentoService.remover).not.toHaveBeenCalled();
    });

    test('não apaga nada se o comprovante não existir (404)', async () => {
      Comprovante.findByPk.mockResolvedValueOnce(null);

      await expect(
        ComprovanteService.excluir('inexistente', 'usuario-1')
      ).rejects.toMatchObject({ statusCode: 404 });

      expect(ArmazenamentoService.remover).not.toHaveBeenCalled();
    });
  });

  test.each(['editar', 'excluir'])(
    '%s rejeita acesso de outro usuário com 403',
    async (operacao) => {
      Comprovante.findByPk.mockResolvedValueOnce({
        id: 'comprovante-1',
        usuarioId: 'outro-usuario',
      });

      const argumentos = operacao === 'editar'
        ? ['comprovante-1', 'usuario-1', { valor: 10.5 }]
        : ['comprovante-1', 'usuario-1'];

      await expect(
        ComprovanteService[operacao](...argumentos)
      ).rejects.toMatchObject({
        statusCode: 403,
        message: 'Você não tem permissão para acessar este comprovante.',
      });
    }
  );
});
