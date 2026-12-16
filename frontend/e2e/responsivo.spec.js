// RNF-02: no celular, as telas principais cabem na largura e a navegação inferior funciona.
import { test, expect } from './apoio.js';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('telas principais cabem na tela do celular e a navegação inferior funciona (RNF-02)', async ({ logado: page }) => {
  for (const rota of ['/dashboard', '/voluntarios', '/suprimentos', '/atendimentos', '/doacoes', '/relatorios']) {
    await page.goto(rota);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra, `rolagem horizontal em ${rota}`).toBeLessThanOrEqual(0);
  }

  await expect(page.getByTestId('desktop-sidebar')).toBeHidden();
  const navInferior = page.getByRole('navigation', { name: 'Navegação rápida' });
  await expect(navInferior).toBeVisible();
  await navInferior.getByRole('link', { name: 'Agenda' }).click();
  await expect(page).toHaveURL(/\/atendimentos/);
});
