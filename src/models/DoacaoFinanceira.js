const { Model } = require('sequelize');
const { FORMAS_PAGAMENTO, STATUS_DOACAO } = require('../constants/doacao');

module.exports = (sequelize, DataTypes) => {
  class DoacaoFinanceira extends Model {
    static associate(models) {
      // Gestor que registrou a doação. SET NULL: o registro financeiro sobrevive ao gestor.
      DoacaoFinanceira.belongsTo(models.GestorONG, {
        foreignKey: 'gestorId',
        as: 'gestor',
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      });
    }
  }

  DoacaoFinanceira.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      // Decimal, nunca ponto flutuante. O MySQL devolve como string ("150.00").
      valor: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        validate: {
          isDecimal: { msg: 'Valor deve ser numérico.' },
          maiorQueZero(valor) {
            if (Number(valor) <= 0) throw new Error('Valor deve ser maior que zero.');
          },
        },
      },
      dataDoacao: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        validate: { isDate: { msg: 'Data da doação inválida.' } },
      },
      formaPagamento: {
        type: DataTypes.ENUM(...Object.keys(FORMAS_PAGAMENTO)),
        allowNull: false,
        validate: {
          isIn: { args: [Object.keys(FORMAS_PAGAMENTO)], msg: 'Forma de pagamento inválida.' },
        },
      },
      anonima: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      nomeDoador: {
        type: DataTypes.STRING(150),
        allowNull: true,
      },
      // Por exemplo, o código da transação PIX.
      referenciaComprovante: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      gestorId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM(...Object.keys(STATUS_DOACAO)),
        allowNull: false,
        defaultValue: 'CONFIRMADA',
      },
      motivoEstorno: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'DoacaoFinanceira',
      tableName: 'doacoes_financeiras',
      hooks: {
        // Doação anônima não guarda o nome do doador.
        beforeSave(doacao, options) {
          if (!doacao.anonima || doacao.nomeDoador === null) return;
          doacao.nomeDoador = null;
          if (Array.isArray(options.fields) && !options.fields.includes('nomeDoador')) {
            options.fields.push('nomeDoador');
          }
        },
      },
      validate: {
        estornoComMotivo() {
          if (this.status === 'ESTORNADA' && !this.motivoEstorno) {
            throw new Error('Informe o motivo do estorno.');
          }
        },
      },
    },
  );

  return DoacaoFinanceira;
};
