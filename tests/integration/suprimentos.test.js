// UC-02 (suprimentos) contra a API e o banco de testes.
const { api, sequelize, obterToken, limparDados, hojeIso, somarDias } = require('./helpers');
const { Suprimento } = require('../../src/models');

let token;
const auth = () => ({ Authorization: `Bearer ${token}` });

const ENTRADA = {
  categoria: 'ALIMENTOS',
  descricao: 'Feijão 1 kg',
  quantidade: 20,
  estadoConservacao: 'NOVO',
  dataValidade: somarDias(hojeIso(), 120),
  dataRecebimento: hojeIso(),
  localizacaoEstoque: 'Prateleira B2',
};

async function registrar(extra = {}) {
  const res = await api().post('/api/suprimentos').set(auth()).send({ ...ENTRADA, ...extra });
  expect(res.status).toBe(201);
  return res.body.suprimento;
}

const mudar = (id, corpo) => api().patch(`/api/suprimentos/${id}/status`).set(auth()).send(corpo);

beforeAll(async () => {
  await limparDados();
  token = await obterToken();
});

afterAll(() => sequelize.close());

test('entrada válida começa como RECEBIDO, com histórico e próximo status', async () => {
  const item = await registrar({ status: 'DISPONIVEL' }); // status enviado pelo cliente é ignorado
  expect(item.status).toBe('RECEBIDO');
  expect(item.proximosStatus).toEqual(['EM_TRIAGEM']);
  expect(item.historico).toHaveLength(1);
  expect(item.historico[0]).toMatchObject({ statusAnterior: null, statusNovo: 'RECEBIDO' });
});

test('quantidade inválida devolve 400 (FE-01)', async () => {
  const res = await api().post('/api/suprimentos').set(auth()).send({ ...ENTRADA, quantidade: 0 });
  expect(res.status).toBe(400);
  expect(res.body.erro.campos.map((c) => c.campo)).toEqual(['quantidade']);
});

test('ciclo completo RECEBIDO → EM_TRIAGEM → DISPONIVEL → ENTREGUE, com histórico e saldo', async () => {
  const item = await registrar();

  expect((await mudar(item.id, { status: 'EM_TRIAGEM' })).status).toBe(200);
  const disponivel = await mudar(item.id, { status: 'DISPONIVEL' });
  expect(disponivel.status).toBe(200);

  const saldo = await api().get('/api/suprimentos/saldo').set(auth());
  const alimentos = saldo.body.saldo.disponivel.porCategoria.find((c) => c.categoria === 'ALIMENTOS');
  expect(alimentos.quantidade).toBe(20);

  const entregue = await mudar(item.id, { status: 'ENTREGUE', observacao: 'Família Silva' });
  expect(entregue.body.suprimento.status).toBe('ENTREGUE');
  expect(entregue.body.suprimento.proximosStatus).toEqual([]);
  expect(entregue.body.suprimento.historico.map((h) => h.statusNovo)).toEqual(['RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL', 'ENTREGUE']);
});

test('pular a triagem devolve 422 e não grava histórico', async () => {
  const item = await registrar();
  const res = await mudar(item.id, { status: 'DISPONIVEL' });
  expect(res.status).toBe(422);
  expect(res.body.erro.mensagem).toMatch(/Transição não permitida/);
  const atual = await api().get(`/api/suprimentos/${item.id}`).set(auth());
  expect(atual.body.suprimento.historico).toHaveLength(1);
});

test('descarte exige motivo e o motivo fica no histórico (FA-01)', async () => {
  const item = await registrar();
  await mudar(item.id, { status: 'EM_TRIAGEM' });

  const semMotivo = await mudar(item.id, { status: 'DESCARTADO' });
  expect(semMotivo.status).toBe(400);
  expect(semMotivo.body.erro.campos.map((c) => c.campo)).toEqual(['observacao']);

  const descartado = await mudar(item.id, { status: 'DESCARTADO', observacao: 'Embalagem violada' });
  expect(descartado.status).toBe(200);
  expect(descartado.body.suprimento.historico.at(-1)).toMatchObject({ statusNovo: 'DESCARTADO', observacao: 'Embalagem violada' });

  const depois = await mudar(item.id, { status: 'DISPONIVEL' });
  expect(depois.status).toBe(422); // estado final
});

test('item vencido não pode ficar Disponível', async () => {
  const item = await registrar();
  await mudar(item.id, { status: 'EM_TRIAGEM' });
  // Simula a passagem do tempo: a validade venceu enquanto o item estava na triagem.
  await Suprimento.update({ dataValidade: somarDias(hojeIso(), -1) }, { where: { id: item.id } });

  const res = await mudar(item.id, { status: 'DISPONIVEL' });
  expect(res.status).toBe(422);
  expect(res.body.erro.mensagem).toMatch(/vencido/);
});
