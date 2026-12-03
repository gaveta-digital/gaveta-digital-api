const { Model, DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Chave que o app gera para cada foto (cabeçalho Idempotency-Key). Serve para o envio
// repetido não criar um segundo comprovante: se a conexão cai depois de a API receber a foto,
// o app não sabe se deu certo e tenta de novo com a MESMA chave; a API reconhece a chave e
// devolve o comprovante que já criou, sem chamar a IA outra vez.
//
// É uma tabela própria (e não uma coluna de comprovantes) porque o servidor usa
// sequelize.sync() sem alter: uma tabela nova é criada sozinha em bancos que já existem; uma
// coluna nova, não.
class ChaveDeEnvio extends Model {
  static associate(models) {
    // apagar o usuário apaga as chaves dele
    ChaveDeEnvio.belongsTo(models.Usuario, {
      foreignKey: 'usuarioId',
      as: 'usuario',
      onDelete: 'CASCADE',
    });
  }
}

ChaveDeEnvio.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    usuarioId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    chave: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    // null enquanto o envio está em andamento. Sem chave estrangeira de propósito: apagar o
    // comprovante deixa o id aqui, e a API trata como "não existe mais" (cria de novo).
    comprovanteId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'ChaveDeEnvio',
    tableName: 'chave_de_envio',
    // a mesma chave só vale uma vez por usuário; é isso que impede dois envios simultâneos
    indexes: [{ unique: true, fields: ['usuarioId', 'chave'] }],
  }
);

module.exports = ChaveDeEnvio;
