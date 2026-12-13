// Configuração lida pela CLI do Sequelize (ver .sequelizerc).
// Reaproveita a mesma configuração da aplicação para os três ambientes.
const { config } = require('./database');

module.exports = {
  development: config,
  test: config,
  production: config,
};
