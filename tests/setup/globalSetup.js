// Roda uma vez antes de todos os testes do Jest: recria o banco de testes.
const { recriarBanco } = require('./banco');

module.exports = async function globalSetup() {
  await recriarBanco();
};
