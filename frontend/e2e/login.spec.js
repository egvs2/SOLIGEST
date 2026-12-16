// Autenticação: login válido, credenciais erradas e acesso sem sessão.
import { test, expect, ADMIN_TESTE } from './apoio.js';

test.describe('Login', () => {
  test('gestor entra com credenciais válidas e cai no dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#login-email').fill(ADMIN_TESTE.email);
    await page.locator('#login-senha').fill(ADMIN_TESTE.senha);
    await page.getByTestId('btn-login-submit').click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Gestor');
  });

  test('senha errada mostra erro e mantém na tela de login', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#login-email').fill(ADMIN_TESTE.email);
    await page.locator('#login-senha').fill('senha-errada');
    await page.getByTestId('btn-login-submit').click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('sem sessão, uma rota interna redireciona para o login', async ({ page }) => {
    await page.goto('/suprimentos');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('sair encerra a sessão', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#login-email').fill(ADMIN_TESTE.email);
    await page.locator('#login-senha').fill(ADMIN_TESTE.senha);
    await page.getByTestId('btn-login-submit').click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByTestId('btn-logout').click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/voluntarios');
    await expect(page).toHaveURL(/\/login$/);
  });
});
