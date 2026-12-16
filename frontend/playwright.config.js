// Testes end-to-end (Playwright) dos fluxos principais do SoliGest.
// Sobe sozinho uma API de testes (porta 3001, banco soligest_test recriado do zero) e o
// front em modo dev (porta 5174) apontado para ela, sem tocar nos dados de desenvolvimento.
// Pré-requisito: o MySQL do Docker rodando (docker compose up -d db).
import { defineConfig, devices } from '@playwright/test';

const API_PORTA = 3001;
const FRONT_PORTA = 5174;
export const API_URL = `http://localhost:${API_PORTA}/api`;

export default defineConfig({
  testDir: './e2e',
  // Os testes compartilham um único banco: rodam um de cada vez.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${FRONT_PORTA}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Maceio',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'API',
      command: 'node ../tests/e2e/apiDeTeste.js',
      url: `http://localhost:${API_PORTA}/health`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      name: 'Front',
      command: `npx vite --port ${FRONT_PORTA} --strictPort`,
      url: `http://localhost:${FRONT_PORTA}`,
      env: { VITE_API_URL: API_URL },
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ],
});
