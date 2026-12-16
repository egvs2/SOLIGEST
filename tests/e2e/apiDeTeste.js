// API usada pelos testes E2E (Playwright): mesma aplicação, mas apontada para o banco
// soligest_test, na porta 3001 e aceitando o front de testes (porta 5174).
// O banco é recriado do zero antes de a API subir, então cada execução começa limpa.
const { configurarAmbienteTeste, recriarBanco } = require('../setup/banco');

configurarAmbienteTeste();
process.env.APP_PORT = process.env.E2E_API_PORT || '3001';
process.env.CORS_ORIGIN = process.env.E2E_FRONT_URL || 'http://localhost:5174';

recriarBanco()
  .then(() => require('../../src/server'))
  .catch((err) => {
    console.error('Não foi possível preparar o banco de testes:', err.message);
    process.exit(1);
  });
