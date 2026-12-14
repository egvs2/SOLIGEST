const { Model } = require('sequelize');
const bcrypt = require('bcryptjs');
const { SALT_ROUNDS } = require('../constants/gestor');

// Gera o hash só uma vez para cada senha nova atribuída ao gestor.
const senhaJaProcessada = new WeakMap();
async function gerarHash(gestor) {
  const { senha } = gestor;
  if (!senha || senhaJaProcessada.get(gestor) === senha) return;
  gestor.senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
  senhaJaProcessada.set(gestor, senha);
}

module.exports = (sequelize, DataTypes) => {
  class GestorONG extends Model {
    static associate(models) {
      GestorONG.hasMany(models.HistoricoStatusSuprimento, { foreignKey: 'gestorId', as: 'alteracoesStatus' });
      GestorONG.hasMany(models.DoacaoFinanceira, { foreignKey: 'gestorId', as: 'doacoesRegistradas' });
    }

    // Compara a senha informada com o hash salvo. Exige que o gestor tenha sido
    // buscado com o escopo 'comSenha' (o escopo padrão não traz o hash).
    async verificarSenha(senha) {
      if (!this.senhaHash || typeof senha !== 'string') return false;
      return bcrypt.compare(senha, this.senhaHash);
    }

    // Segunda barreira: mesmo que o hash venha carregado, ele nunca vai para a resposta.
    toJSON() {
      const dados = { ...this.get() };
      delete dados.senhaHash;
      delete dados.senha;
      return dados;
    }
  }

  GestorONG.init(
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      nome: {
        type: DataTypes.STRING(150),
        allowNull: false,
        validate: { notEmpty: { msg: 'Nome é obrigatório.' } },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: { name: 'uq_gestores_email', msg: 'E-mail já cadastrado.' },
        validate: {
          notEmpty: { msg: 'E-mail é obrigatório.' },
          isEmail: { msg: 'E-mail inválido.' },
        },
        set(valor) {
          this.setDataValue('email', typeof valor === 'string' ? valor.trim().toLowerCase() : valor);
        },
      },
      // Senha em texto puro: só existe na memória, nunca é gravada.
      senha: {
        type: DataTypes.VIRTUAL,
        validate: {
          len: { args: [8, 72], msg: 'A senha deve ter entre 8 e 72 caracteres.' },
        },
      },
      senhaHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: { notNull: { msg: 'Senha é obrigatória.' } },
      },
    },
    {
      sequelize,
      modelName: 'GestorONG',
      tableName: 'gestores',
      defaultScope: { attributes: { exclude: ['senhaHash'] } },
      scopes: { comSenha: { attributes: { include: ['senhaHash'] } } },
      hooks: {
        // Antes da validação, para que senhaHash (NOT NULL) já esteja preenchido no create.
        async beforeValidate(gestor) {
          await gerarHash(gestor);
        },
        // Cobre o save com validate: false e garante que senhaHash entre na lista de
        // campos gravados em gestor.update({ senha }) (lá a lista vem só dos campos enviados).
        async beforeSave(gestor, options) {
          await gerarHash(gestor);
          if (gestor.senha && Array.isArray(options.fields) && !options.fields.includes('senhaHash')) {
            options.fields.push('senhaHash');
          }
        },
      },
    },
  );

  return GestorONG;
};
