const { UniqueConstraintError } = require('sequelize');
const { ChaveDeEnvio } = require('../models');

const ChaveDeEnvioRepository = {
  // Tenta reservar a chave para este usuário. Devolve o registro novo, ou null se a chave já
  // existia (a restrição de unicidade resolve a corrida entre dois envios simultâneos).
  async reservar(usuarioId, chave) {
    try {
      return await ChaveDeEnvio.create({ usuarioId, chave });
    } catch (erro) {
      if (erro instanceof UniqueConstraintError) return null;
      throw erro;
    }
  },

  async buscar(usuarioId, chave) {
    return ChaveDeEnvio.findOne({ where: { usuarioId, chave } });
  },

  async vincularComprovante(id, comprovanteId) {
    return ChaveDeEnvio.update({ comprovanteId }, { where: { id } });
  },

  async liberar(id) {
    return ChaveDeEnvio.destroy({ where: { id } });
  },
};

module.exports = ChaveDeEnvioRepository;
