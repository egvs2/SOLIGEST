// UC-01: cadastro de voluntário e bloqueio de CPF duplicado.
import { test, expect, gerarCpf } from './apoio.js';

async function preencherVoluntario(page, cpf) {
  await page.getByTestId('campo-nomeCompleto').fill('Maria das Dores');
  await page.getByTestId('campo-cpf').fill(cpf);
  await page.getByTestId('campo-telefone').fill('82988887777');
  await page.getByTestId('campo-email').fill('maria@exemplo.com');
  await page.getByTestId('campo-disponibilidade').fill('Segunda e quarta, manhã');
  await page.getByTestId('btn-salvar-voluntario').click();
}

test('cadastra um voluntário e recusa o mesmo CPF (UC-01)', async ({ logado: page }) => {
  const cpf = gerarCpf();

  await page.goto('/voluntarios');
  await page.getByTestId('btn-novo-voluntario').click();
  await preencherVoluntario(page, cpf);

  await expect(page).toHaveURL(/\/voluntarios$/);
  const tabela = page.getByTestId('tabela-voluntarios');
  await expect(tabela).toContainText('Maria das Dores');
  // A listagem mostra o CPF protegido (LGPD): só os 3 primeiros e os 2 últimos dígitos.
  await expect(tabela).toContainText(`${cpf.slice(0, 3)}.***.***-${cpf.slice(-2)}`);

  // FA: CPF já cadastrado
  await page.getByTestId('btn-novo-voluntario').click();
  await preencherVoluntario(page, cpf);
  await expect(page.getByTestId('erro-cpf')).toBeVisible();
  await expect(page).toHaveURL(/\/voluntarios\/novo$/);
});
