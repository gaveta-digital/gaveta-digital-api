const ComprovanteService = require('../services/ComprovanteService');

function tratarErroConhecido(erro, res, next) {
  if (erro.statusCode) {
    return res.status(erro.statusCode).json({ erro: erro.message });
  }

  return next(erro);
}

// Chave que o app gera para cada foto (UUID); aceita letras, números, "_" e "-" de 8 a 64
// caracteres. Sem o cabeçalho, o envio funciona como antes (sem proteção contra repetição).
const FORMATO_DA_CHAVE_DE_ENVIO = /^[A-Za-z0-9_-]{8,64}$/;

const ComprovanteController = {
  async criar(req, res, next) {
    try {
      const chaveRecebida = req.get('Idempotency-Key');
      const chaveDeEnvio = typeof chaveRecebida === 'string' ? chaveRecebida.trim() : '';

      if (chaveRecebida !== undefined && !FORMATO_DA_CHAVE_DE_ENVIO.test(chaveDeEnvio)) {
        return res.status(400).json({ erro: 'Chave de envio inválida.' });
      }

      const { comprovante, reaproveitado } = await ComprovanteService.criarComIAUmaVez(
        req.usuarioId,
        req.file,
        chaveDeEnvio || undefined
      );

      // 201 quando criou; 200 quando era o mesmo envio repetido e só devolveu o que já existia
      return res.status(reaproveitado ? 200 : 201).json({
        status: 'sucesso',
        data: comprovante,
      });
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },

  async listar(req, res, next) {
    try {
      const comprovantes = await ComprovanteService.listar(
        req.usuarioId,
        req.query || {}
      );

      return res.status(200).json({
        status: 'sucesso',
        data: comprovantes,
      });
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },

  async resumo(req, res, next) {
    try {
      const resumo = await ComprovanteService.resumo(
        req.usuarioId,
        req.query || {}
      );

      return res.status(200).json({
        status: 'sucesso',
        data: resumo,
      });
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },

  async detalhar(req, res, next) {
    try {
      const comprovante = await ComprovanteService.detalhar(
        req.params.id,
        req.usuarioId
      );

      return res.status(200).json({
        status: 'sucesso',
        data: comprovante,
      });
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },

  async imagem(req, res, next) {
    try {
      const { caminhoCompleto, mimeType } = await ComprovanteService.obterImagem(
        req.params.id,
        req.usuarioId
      );

      res.type(mimeType);
      return res.sendFile(caminhoCompleto);
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },

  async editar(req, res, next) {
    try {
      const comprovante = await ComprovanteService.editar(
        req.params.id,
        req.usuarioId,
        req.body
      );

      return res.status(200).json({
        status: 'sucesso',
        data: comprovante,
      });
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },

  async excluir(req, res, next) {
    try {
      await ComprovanteService.excluir(req.params.id, req.usuarioId);
      return res.status(204).send();
    } catch (erro) {
      return tratarErroConhecido(erro, res, next);
    }
  },
};

module.exports = ComprovanteController;
