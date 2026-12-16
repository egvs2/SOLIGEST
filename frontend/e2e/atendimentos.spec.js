// UC-03: agendamento de atendimento e bloqueio de conflito de horário.
import { test, expect, criarVoluntario, proximoDiaUtil } from './apoio.js';

async function agendar(page, { data, voluntarioId, beneficiario }) {
  await page.goto(`/atendimentos/novo?data=${data}`);
  await page.getByTestId('campo-nomeBeneficiario').fill(beneficiario);
  await page.getByTestId('campo-data').fill(data);
  await page.getByTestId('campo-horaInicio').fill('09:00');
  await page.getByTestId('campo-duracaoMinutos').selectOption('60');
  await page.getByTestId('campo-voluntarioId').selectOption(String(voluntarioId));
  await page.getByTestId('campo-sala').selectOption('Sala 1');
  await page.getByTestId('btn-salvar-atendimento').click();
}

test('agenda um atendimento e bloqueia outro no mesmo horário (UC-03)', async ({ logado: page, request, token }) => {
  const voluntario = await criarVoluntario(request, token);
  const data = proximoDiaUtil();

  await agendar(page, { data, voluntarioId: voluntario.id, beneficiario: 'José da Silva' });
  await expect(page).toHaveURL(new RegExp(`/atendimentos\\?visao=dia&data=${data}`));
  await expect(page.getByTestId('agenda-dia')).toContainText('José da Silva');

  // FA-01: mesmo voluntário, mesma sala, mesmo horário
  await agendar(page, { data, voluntarioId: voluntario.id, beneficiario: 'Ana Souza' });
  await expect(page.getByTestId('alerta-conflito')).toBeVisible();
  await expect(page.getByTestId('alerta-conflito')).toContainText('09:00');
  await expect(page).toHaveURL(/\/atendimentos\/novo/);
});
