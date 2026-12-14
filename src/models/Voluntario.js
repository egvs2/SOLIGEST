const { Model } = require('sequelize');
const { STATUS_VOLUNTARIO } = require('../constants/voluntario');
const { normalizarCpf, cpfValido } = require('../utils/cpf');

module.exports = (sequelize, DataTypes) => {
  class Voluntario extends Model {
    static associate(models) {
      // 1 voluntário para 0..* atendimentos (diagrama de classes da AV2, seção 4.3).
      // RESTRICT: voluntário com atendimentos não pode ser excluído fisicamente.
      Voluntario.hasMany(models.AtendimentoSocial, {
        foreignKey: 'voluntarioId',
        as: 'atendimentos',
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      });
    }

    async ativar(options) {
      return this.update({ status: 'ATIVO' }, options);
    }

    // "Excluir" um voluntário é inativá-lo (exclusão lógica, RF-01).
    async inativar(options) {
      return this.update({ status: 'INATIVO' }, options);
    }
  }

  const obrigatorio = (campo) => ({ notEmpty: { msg: `${campo} é obrigatório.` } });

  Voluntario.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nomeCompleto: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: obrigatorio('Nome completo'),
      },
      cpf: {
        type: DataTypes.CHAR(11),
        allowNull: false,
        unique: { name: 'uq_voluntarios_cpf', msg: 'Voluntário já possui cadastro com este CPF.' },
        // Guardado só com dígitos, venha com máscara ou não.
        set(valor) {
          this.setDataValue('cpf', normalizarCpf(valor));
        },
        validate: {
          notEmpty: { msg: 'CPF é obrigatório.' },
          cpfValido(valor) {
            if (!cpfValido(valor)) throw new Error('CPF inválido.');
          },
        },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'E-mail é obrigatório.' },
          isEmail: { msg: 'E-mail inválido.' },
        },
        set(valor) {
          this.setDataValue('email', typeof valor === 'string' ? valor.trim().toLowerCase() : valor);
        },
      },
      telefone: {
        type: DataTypes.STRING(20),
        allowNull: false,
        validate: obrigatorio('Telefone/WhatsApp'),
      },
      // Texto descritivo nesta versão, por exemplo "segunda a sexta, manhã".
      disponibilidade: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: obrigatorio('Disponibilidade de horário'),
      },
      areaAtuacao: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: obrigatorio('Área de atuação'),
      },
      status: {
        type: DataTypes.ENUM(...Object.keys(STATUS_VOLUNTARIO)),
        allowNull: false,
        defaultValue: 'ATIVO',
        validate: {
          isIn: { args: [Object.keys(STATUS_VOLUNTARIO)], msg: 'Status inválido.' },
        },
      },
    },
    {
      sequelize,
      modelName: 'Voluntario',
      tableName: 'voluntarios',
    },
  );

  return Voluntario;
};
