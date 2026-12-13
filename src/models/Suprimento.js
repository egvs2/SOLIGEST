const { Model } = require('sequelize');
const {
  CATEGORIAS,
  STATUS_SUPRIMENTO,
  ESTADOS_CONSERVACAO,
  CATEGORIAS_COM_VALIDADE,
} = require('../constants/suprimento');

module.exports = (sequelize, DataTypes) => {
  class Suprimento extends Model {
    static associate(models) {
      Suprimento.hasMany(models.HistoricoStatusSuprimento, {
        foreignKey: 'suprimentoId',
        as: 'historico',
      });
    }
  }

  Suprimento.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      categoria: {
        type: DataTypes.ENUM(...Object.keys(CATEGORIAS)),
        allowNull: false,
        validate: {
          isIn: { args: [Object.keys(CATEGORIAS)], msg: 'Categoria inválida.' },
        },
      },
      descricao: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: { msg: 'Descrição é obrigatória.' } },
      },
      quantidade: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          isInt: { msg: 'Quantidade deve ser um número inteiro.' },
          min: { args: [1], msg: 'Quantidade deve ser maior que zero.' },
        },
      },
      estadoConservacao: {
        type: DataTypes.ENUM(...Object.keys(ESTADOS_CONSERVACAO)),
        allowNull: false,
        validate: {
          isIn: { args: [Object.keys(ESTADOS_CONSERVACAO)], msg: 'Estado de conservação inválido.' },
        },
      },
      dataValidade: {
        type: DataTypes.DATEONLY,
        allowNull: true, // roupas e utensílios não têm validade
      },
      dataRecebimento: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      localizacaoEstoque: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { notEmpty: { msg: 'Localização no estoque é obrigatória.' } },
      },
      nomeDoador: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(...Object.keys(STATUS_SUPRIMENTO)),
        allowNull: false,
        defaultValue: 'RECEBIDO',
      },
    },
    {
      sequelize,
      modelName: 'Suprimento',
      tableName: 'suprimentos',
      validate: {
        validadeObrigatoria() {
          if (CATEGORIAS_COM_VALIDADE.includes(this.categoria) && !this.dataValidade) {
            throw new Error(`Data de validade é obrigatória para ${CATEGORIAS[this.categoria]}.`);
          }
        },
      },
    },
  );

  return Suprimento;
};
