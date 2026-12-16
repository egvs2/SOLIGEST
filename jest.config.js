// Testes do back-end: unitários (tests/unit) e de integração com a API (tests/integration).
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],
  globalSetup: '<rootDir>/tests/setup/globalSetup.js',
  setupFiles: ['<rootDir>/tests/setup/ambiente.js'],
  // Os testes de integração dividem o mesmo banco: um arquivo por vez.
  maxWorkers: 1,
  testTimeout: 20000,
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
    '!src/database/**',
    '!src/config/sequelize-cli.js',
  ],
  coverageReporters: ['text-summary', 'text', 'html'],
  coverageDirectory: 'coverage',
};
