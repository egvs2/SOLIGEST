// Doações, relatório de horas e dashboard contra a API e o banco de testes.
const { api, sequelize, obterToken, limparDados, hojeIso, somarDias, criarVoluntario, proximoDiaUtil } = require('./helpers');
const { AtendimentoSocial } = require('../../src/models');
const { montarDataHora } = require('../../src/utils/agenda');

let token;
const auth = () => ({ Authorization: `Bearer ${token}` });
const HOJE = hojeIso();
const doar = (extra) => api().post('/api/doacoes').set(auth()).send({ valor: '100.00', dataDoacao: HOJE, formaPagamento: 'PIX', ...extra });

beforeAll(async () => {
  await limparDados();
  token = await obterToken();
});

afterAll(() => sequelize.close());

describe('doações', () => {
  let estornavel;

  test('registro devolve 201 e doação anônima não guarda o nome do doador', async () => {
    const res = await doar({ anonima: true, nomeDoador: 'Não deveria aparecer' });
    expect(res.status).toBe(201);
    expect(res.body.doacao).toMatchObject({ anonima: true, nomeDoador: null, status: 'CONFIRMADA', valor: '100.00' });

    const identificada = await doar({ valor: '250,50', formaPagamento: 'BOLETO', nomeDoador: 'Empresa X' });
    expect(identificada.body.doacao).toMatchObject({ nomeDoador: 'Empresa X', valor: '250.50' });
    estornavel = identificada.body.doacao;
  });

  test('estorno exige motivo, muda o status e sai do total do período', async () => {
    const semMotivo = await api().patch(`/api/doacoes/${estornavel.id}/status`).set(auth()).send({ status: 'ESTORNADA' });
    expect(semMotivo.status).toBe(400);

    const res = await api().patch(`/api/doacoes/${estornavel.id}/status`).set(auth()).send({ status: 'ESTORNADA', motivoEstorno: 'Duplicada' });
    expect(res.status).toBe(200);
    expect(res.body.doacao).toMatchObject({ status: 'ESTORNADA', motivoEstorno: 'Duplicada' });

    const deNovo = await api().patch(`/api/doacoes/${estornavel.id}/status`).set(auth()).send({ status: 'ESTORNADA', motivoEstorno: 'x' });
    expect(deNovo.status).toBe(422);

    const lista = await api().get(`/api/doacoes?dataInicio=${HOJE}&dataFim=${HOJE}`).set(auth());
    expect(lista.body.total).toBe(2);
    expect(lista.body.totalPeriodo).toBe('100.00');
  });

  test('comprovante sai em PDF', async () => {
    const res = await api().get(`/api/doacoes/${estornavel.id}/comprovante?formato=pdf`).set(auth());
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/pdf/);
  });
});

describe('relatório de horas', () => {
  test('conta só os atendimentos realizados', async () => {
    const vol = await criarVoluntario(token, { nomeCompleto: 'Horas Teste' });
    const ontem = somarDias(HOJE, -1);
    const base = { nomeBeneficiario: 'B', tipoAtendimento: 'Acolhimento', sala: 'Sala 9', voluntarioId: vol.id };
    // Inseridos direto no banco: a API não deixa marcar como Realizado algo que não aconteceu.
    await AtendimentoSocial.bulkCreate([
      { ...base, dataHoraInicio: montarDataHora(ontem, '08:00'), dataHoraFim: montarDataHora(ontem, '09:30'), status: 'REALIZADO' },
      { ...base, dataHoraInicio: montarDataHora(ontem, '10:00'), dataHoraFim: montarDataHora(ontem, '11:00'), status: 'CANCELADO' },
      { ...base, dataHoraInicio: montarDataHora(ontem, '13:00'), dataHoraFim: montarDataHora(ontem, '14:00'), status: 'CONFIRMADO' },
    ]);

    const res = await api().get(`/api/relatorios/horas-voluntarios?dataInicio=${ontem}&dataFim=${HOJE}`).set(auth());
    expect(res.status).toBe(200);
    const linha = res.body.voluntarios.find((v) => v.voluntarioId === vol.id);
    expect(linha).toMatchObject({ atendimentosRealizados: 1, horasTrabalhadas: '1.50' });
  });
});

describe('dashboard', () => {
  test('indicadores batem com os dados inseridos no teste', async () => {
    // Estoque: 30 unidades de roupas disponíveis.
    const sup = await api().post('/api/suprimentos').set(auth()).send({
      categoria: 'ROUPAS', descricao: 'Casacos', quantidade: 30, estadoConservacao: 'BOM', dataRecebimento: HOJE, localizacaoEstoque: 'A1',
    });
    await api().patch(`/api/suprimentos/${sup.body.suprimento.id}/status`).set(auth()).send({ status: 'EM_TRIAGEM' });
    await api().patch(`/api/suprimentos/${sup.body.suprimento.id}/status`).set(auth()).send({ status: 'DISPONIVEL' });

    // Um atendimento agendado nos próximos dias úteis.
    const vol = await criarVoluntario(token, { nomeCompleto: 'Dash Teste' });
    const dia = proximoDiaUtil(1);
    await api().post('/api/atendimentos').set(auth()).send({
      nomeBeneficiario: 'B', tipoAtendimento: 'Acolhimento', data: dia, horaInicio: '09:00', sala: 'Sala 5', voluntarioId: vol.id,
    });

    const res = await api().get('/api/dashboard').set(auth());
    expect(res.status).toBe(200);
    const { arrecadacao, estoque, voluntarios, atendimentos } = res.body;

    expect(Number(arrecadacao.mesAtual.total)).toBe(100); // só a doação confirmada; a estornada não conta
    expect(estoque.disponivel.porCategoria.find((c) => c.categoria === 'ROUPAS').quantidade).toBe(30);
    expect(voluntarios.ativos).toBe(2); // "Horas Teste" e "Dash Teste"
    const diasAte = (new Date(`${dia}T00:00:00Z`) - new Date(`${HOJE}T00:00:00Z`)) / 86400000;
    if (diasAte < 7) expect(atendimentos.agendadosSemana).toBe(1);
  });
});
