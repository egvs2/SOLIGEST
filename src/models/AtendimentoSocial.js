const { Model } = require('sequelize');
const { STATUS_ATENDIMENTO } = require('../constants/atendimento');

module.exports = (sequelize, DataTypes) => {
  class AtendimentoSocial extends Model {
    static associate(models) {
      // Voluntario pertence à parte do Emerson; associa só quando o modelo existir.
      if (models.Voluntario) {
        AtendimentoSocial.belongsTo(models.Voluntario, {
          foreignKey: 'voluntarioId',
          as: 'voluntario',
        });
      }
    }
  }

  AtendimentoSocial.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nomeBeneficiario: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: { msg: 'Nome do beneficiário é obrigatório.' } },
      },
      tipoAtendimento: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: { msg: 'Tipo de atendimento é obrigatório.' } },
      },
      dataHoraInicio: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      dataHoraFim: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      sala: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: { notEmpty: { msg: 'Sala é obrigatória.' } },
      },
      voluntarioId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      observacoes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(...Object.keys(STATUS_ATENDIMENTO)),
        allowNull: false,
        defaultValue: 'AGENDADO',
      },
    },
    {
      sequelize,
      modelName: 'AtendimentoSocial',
      tableName: 'atendimentos_sociais',
      validate: {
        fimDepoisDoInicio() {
          if (this.dataHoraInicio && this.dataHoraFim
            && new Date(this.dataHoraFim) <= new Date(this.dataHoraInicio)) {
            throw new Error('O fim do atendimento deve ser posterior ao início.');
          }
        },
      },
    },
  );

  return AtendimentoSocial;
};
