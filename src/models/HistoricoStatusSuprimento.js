const { Model } = require('sequelize');
const { STATUS_SUPRIMENTO } = require('../constants/suprimento');

// Registro imutável de cada mudança de status de um suprimento (rastreabilidade do UC-02).
// Não está no diagrama da AV2: decisão registrada no PLANNER, fase 02.
module.exports = (sequelize, DataTypes) => {
  class HistoricoStatusSuprimento extends Model {
    static associate(models) {
      HistoricoStatusSuprimento.belongsTo(models.Suprimento, {
        foreignKey: 'suprimentoId',
        as: 'suprimento',
      });

      // GestorONG pertence à parte do Emerson; associa só quando o modelo existir.
      if (models.GestorONG) {
        HistoricoStatusSuprimento.belongsTo(models.GestorONG, {
          foreignKey: 'gestorId',
          as: 'gestor',
          constraints: false,
        });
      }
    }
  }

  const status = Object.keys(STATUS_SUPRIMENTO);

  HistoricoStatusSuprimento.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      suprimentoId: { type: DataTypes.INTEGER, allowNull: false },
      statusAnterior: {
        type: DataTypes.ENUM(...status),
        allowNull: true, // nulo no primeiro registro (entrada do suprimento)
      },
      statusNovo: {
        type: DataTypes.ENUM(...status),
        allowNull: false,
      },
      gestorId: { type: DataTypes.INTEGER, allowNull: true },
      observacao: { type: DataTypes.STRING(255), allowNull: true },
    },
    {
      sequelize,
      modelName: 'HistoricoStatusSuprimento',
      tableName: 'historico_status_suprimentos',
      updatedAt: false, // o registro nunca muda depois de criado
      hooks: {
        beforeUpdate() {
          throw new Error('Registros de histórico de status não podem ser alterados.');
        },
        beforeDestroy() {
          throw new Error('Registros de histórico de status não podem ser excluídos.');
        },
        beforeBulkUpdate() {
          throw new Error('Registros de histórico de status não podem ser alterados.');
        },
        beforeBulkDestroy() {
          throw new Error('Registros de histórico de status não podem ser excluídos.');
        },
      },
    },
  );

  return HistoricoStatusSuprimento;
};
