// UC-02: entrada de suprimento, triagem até Disponível e reflexo no saldo do estoque.
import { test, expect } from './apoio.js';

test('registra entrada, leva o lote a Disponível e o saldo aumenta (UC-02)', async ({ logado: page }) => {
  await page.goto('/suprimentos');
  const cartaoRoupas = page.getByTestId('saldo-estoque').locator('.card').filter({ hasText: 'Roupas' });
  await expect(cartaoRoupas).toContainText('0 lote(s)');

  await page.getByTestId('btn-novo-suprimento').click();
  await page.getByTestId('campo-categoria').selectOption('ROUPAS');
  await page.getByTestId('campo-descricao').fill('Agasalho infantil');
  await page.getByTestId('campo-quantidade').fill('12');
  await page.getByTestId('campo-localizacaoEstoque').fill('Prateleira B2');
  await page.getByTestId('btn-salvar-suprimento').click();

  // Vai para o detalhe do lote, já como Recebido
  await expect(page).toHaveURL(/\/suprimentos\/\d+$/);
  await expect(page.getByTestId('historico-suprimento')).toContainText('Recebido');

  // Recebido -> Em triagem -> Disponível (só as transições permitidas aparecem)
  for (const [proximo, rotulo] of [['EM_TRIAGEM', 'Em Triagem'], ['DISPONIVEL', 'Disponível']]) {
    await page.getByTestId('seletor-status-suprimento').selectOption(proximo);
    await page.getByTestId('btn-confirmar-transicao').click();
    await expect(page.getByTestId('historico-suprimento')).toContainText(rotulo);
  }

  await page.goto('/suprimentos');
  await expect(cartaoRoupas).toContainText('12');
  await expect(cartaoRoupas).toContainText('1 lote(s)');
});
