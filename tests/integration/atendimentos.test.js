// UC-03 (atendimentos) contra a API e o banco de testes.
const { api, sequelize, obterToken, limparDados, proximoDiaUtil, criarVoluntario } = require('./helpers');

let token;
let maria;
let joao;
const DIA = proximoDiaUtil();
const auth = () => ({ Authorization: `Bearer ${token}` });

function dados(extra = {}) {
  return {
    nomeBeneficiario: 'Beneficiário Teste',
    tipoAtendimento: 'Acolhimento social',
    data: DIA,
    horaInicio: '10:00',
    duracaoMinutos: 60,
    sala: 'Sala 1',
    voluntarioId: maria.id,
    ...extra,
  };
}

const agendar = (extra) => api().post('/api/atendimentos').set(auth()).send(dados(extra));

beforeAll(async () => {
  await limparDados();
  token = await obterToken();
  maria = await criarVoluntario(token, { nomeCompleto: 'Maria Agenda' });
  joao = await criarVoluntario(token, { nomeCompleto: 'João Agenda' });
});

afterAll(() => sequelize.close());

test('agendamento válido devolve 201 com status AGENDADO e horário de Brasília', async () => {
  const res = await agendar();
  expect(res.status).toBe(201);
  expect(res.body.atendimento).toMatchObject({
    status: 'AGENDADO', data: DIA, horaInicio: '10:00', horaFim: '11:00', duracaoMinutos: 60,
    proximosStatus: ['CONFIRMADO', 'CANCELADO'],
  });
});

test('conflito de voluntário devolve 409 com sugestões (FA-01)', async () => {
  const res = await agendar({ horaInicio: '10:30', sala: 'Sala 2' });
  expect(res.status).toBe(409);
  expect(res.body.erro.detalhes.conflitoCom).toBe('VOLUNTARIO');
  expect(res.body.erro.campos.map((c) => c.campo)).toEqual(['voluntarioId']);
  expect(res.body.erro.detalhes.sugestoes.salaLivreNoHorario).toBe(true);
  expect(res.body.erro.detalhes.sugestoes.voluntariosLivres.map((v) => v.id)).toContain(joao.id);
  const horas = res.body.erro.detalhes.sugestoes.horariosLivres.map((h) => h.horaInicio);
  expect(horas.length).toBeGreaterThan(0);
  expect(horas).not.toContain('10:00');
});

test('conflito de sala devolve 409 indicando a sala', async () => {
  const res = await agendar({ voluntarioId: joao.id, horaInicio: '10:00' });
  expect(res.status).toBe(409);
  expect(res.body.erro.detalhes.conflitoCom).toBe('SALA');
  expect(res.body.erro.campos.map((c) => c.campo)).toEqual(['sala']);
});

test('horário encostado não é conflito', async () => {
  const res = await agendar({ horaInicio: '11:00' });
  expect(res.status).toBe(201);
});

test('voluntário inativo não pode receber atendimento (422)', async () => {
  const pedro = await criarVoluntario(token, { nomeCompleto: 'Pedro Inativo' });
  await api().patch(`/api/voluntarios/${pedro.id}/status`).set(auth()).send({ status: 'INATIVO' });
  const res = await agendar({ voluntarioId: pedro.id, horaInicio: '15:00', sala: 'Sala 3' });
  expect(res.status).toBe(422);
  expect(res.body.erro.mensagem).toMatch(/inativo/);
});

test('cancelar libera o horário e estados finais não mudam', async () => {
  const criado = await agendar({ horaInicio: '14:00', sala: 'Sala 2' });
  const id = criado.body.atendimento.id;

  const cancelado = await api().patch(`/api/atendimentos/${id}/status`).set(auth()).send({ status: 'CANCELADO' });
  expect(cancelado.body.atendimento.status).toBe('CANCELADO');

  expect((await agendar({ horaInicio: '14:00', sala: 'Sala 2' })).status).toBe(201);

  const reabrir = await api().patch(`/api/atendimentos/${id}/status`).set(auth()).send({ status: 'AGENDADO' });
  expect(reabrir.status).toBe(422);
});

test('reagendar move o horário e confere conflito de novo', async () => {
  const criado = await agendar({ horaInicio: '16:00', sala: 'Sala 3', voluntarioId: joao.id });
  const id = criado.body.atendimento.id;

  const movido = await api().put(`/api/atendimentos/${id}`).set(auth()).send(dados({ horaInicio: '17:00', sala: 'Sala 3', voluntarioId: joao.id }));
  expect(movido.status).toBe(200);
  expect(movido.body.atendimento.horaInicio).toBe('17:00');

  const emCima = await api().put(`/api/atendimentos/${id}`).set(auth()).send(dados({ horaInicio: '10:00', sala: 'Sala 3' }));
  expect(emCima.status).toBe(409); // Maria já está ocupada às 10:00
});

test('agenda do dia lista os atendimentos com o nome do voluntário', async () => {
  const res = await api().get(`/api/atendimentos?dataInicio=${DIA}&dataFim=${DIA}&voluntarioId=${maria.id}`).set(auth());
  expect(res.status).toBe(200);
  expect(res.body.itens.length).toBeGreaterThanOrEqual(2);
  expect(res.body.itens[0].voluntario.nomeCompleto).toBe('Maria Agenda');
});
