// UC-03: choque de horário, horário de funcionamento e horários livres.
const {
  encontrarConflitos, foraDoFuncionamento, horariosLivres, montarDataHora, partesBrasilia, chaveSala,
} = require('../../src/utils/agenda');
const { TRANSICOES_ATENDIMENTO } = require('../../src/constants/atendimento');
const { validarAgendamento } = require('../../src/validators/atendimentoValidator');

const DIA = '2030-03-12'; // terça-feira
const FUNCIONAMENTO = { abertura: '08:00', fechamento: '18:00', dias: [1, 2, 3, 4, 5] };

// Atendimento existente de 10:00 às 11:00, voluntário 1, Sala 1.
const EXISTENTE = {
  id: 1,
  dataHoraInicio: montarDataHora(DIA, '10:00'),
  dataHoraFim: montarDataHora(DIA, '11:00'),
  voluntarioId: 1,
  sala: 'Sala 1',
  status: 'AGENDADO',
};

function pedido(inicio, fim, extra = {}) {
  return { inicio: montarDataHora(DIA, inicio), fim: montarDataHora(DIA, fim), voluntarioId: 1, sala: 'Sala 1', ...extra };
}

describe('encontrarConflitos', () => {
  test.each([
    ['sobreposição total', '10:00', '11:00'],
    ['parcial no início', '09:30', '10:30'],
    ['parcial no fim', '10:30', '11:30'],
    ['um dentro do outro', '10:15', '10:45'],
    ['um envolvendo o outro', '09:00', '12:00'],
  ])('%s é conflito', (_, ini, fim) => {
    const c = encontrarConflitos(pedido(ini, fim), [EXISTENTE]);
    expect(c.voluntario).toHaveLength(1);
    expect(c.sala).toHaveLength(1);
  });

  test.each([
    ['encostado antes', '09:00', '10:00'],
    ['encostado depois', '11:00', '12:00'],
  ])('%s não é conflito', (_, ini, fim) => {
    expect(encontrarConflitos(pedido(ini, fim), [EXISTENTE])).toEqual({ voluntario: [], sala: [] });
  });

  test('mesmo horário em outro dia não é conflito', () => {
    const outroDia = { ...pedido('10:00', '11:00'), inicio: montarDataHora('2030-03-13', '10:00'), fim: montarDataHora('2030-03-13', '11:00') };
    expect(encontrarConflitos(outroDia, [EXISTENTE])).toEqual({ voluntario: [], sala: [] });
  });

  test('atendimento cancelado não ocupa o horário', () => {
    expect(encontrarConflitos(pedido('10:00', '11:00'), [{ ...EXISTENTE, status: 'CANCELADO' }])).toEqual({ voluntario: [], sala: [] });
  });

  test.each(['CONFIRMADO', 'REALIZADO'])('atendimento %s ocupa o horário', (status) => {
    expect(encontrarConflitos(pedido('10:00', '11:00'), [{ ...EXISTENTE, status }]).voluntario).toHaveLength(1);
  });

  test('separa conflito só do voluntário e só da sala', () => {
    expect(encontrarConflitos(pedido('10:00', '11:00', { sala: 'Sala 2' }), [EXISTENTE])).toEqual({ voluntario: [EXISTENTE], sala: [] });
    expect(encontrarConflitos(pedido('10:00', '11:00', { voluntarioId: 2 }), [EXISTENTE])).toEqual({ voluntario: [], sala: [EXISTENTE] });
  });

  test('sala é comparada sem diferenciar maiúsculas, acentos e espaços', () => {
    expect(chaveSala('  SALA   1 ')).toBe(chaveSala('sala 1'));
    expect(chaveSala('Sála 1')).toBe(chaveSala('Sala 1'));
    expect(encontrarConflitos(pedido('10:00', '11:00', { voluntarioId: 2, sala: 'sala 1' }), [EXISTENTE]).sala).toHaveLength(1);
  });

  test('no reagendamento, o próprio atendimento é ignorado', () => {
    expect(encontrarConflitos(pedido('10:30', '11:30', { ignorarId: 1 }), [EXISTENTE])).toEqual({ voluntario: [], sala: [] });
  });
});

describe('horário de funcionamento', () => {
  test('dentro do horário passa', () => {
    expect(foraDoFuncionamento(DIA, '08:00', 60, FUNCIONAMENTO)).toBeNull();
    expect(foraDoFuncionamento(DIA, '17:00', 60, FUNCIONAMENTO)).toBeNull();
  });

  test('antes da abertura, depois do fechamento e no fim de semana são recusados', () => {
    expect(foraDoFuncionamento(DIA, '07:30', 60, FUNCIONAMENTO)).toMatch(/entre 08:00 e 18:00/);
    expect(foraDoFuncionamento(DIA, '17:30', 60, FUNCIONAMENTO)).toMatch(/entre 08:00 e 18:00/);
    expect(foraDoFuncionamento('2030-03-16', '10:00', 60, FUNCIONAMENTO)).toMatch(/dia da semana/); // sábado
  });

  test('o validador recusa agendamento no passado e fora do funcionamento', () => {
    const base = { nomeBeneficiario: 'Ana', tipoAtendimento: 'Acolhimento', sala: 'Sala 1', voluntarioId: 1, duracaoMinutos: 60 };
    const agora = montarDataHora(DIA, '12:00');
    const erro = (data, horaInicio) => validarAgendamento({ ...base, data, horaInicio }, agora).erros.map((e) => e.mensagem).join(' ');
    expect(erro(DIA, '09:00')).toMatch(/passado/);
    expect(erro(DIA, '19:00')).toMatch(/entre 08:00 e 18:00/);
    expect(validarAgendamento({ ...base, data: DIA, horaInicio: '14:00' }, agora).valido).toBe(true);
  });

  test('duração fora dos limites é recusada', () => {
    const base = { nomeBeneficiario: 'Ana', tipoAtendimento: 'Acolhimento', sala: 'Sala 1', voluntarioId: 1, data: DIA, horaInicio: '14:00' };
    const agora = montarDataHora(DIA, '08:00');
    expect(validarAgendamento({ ...base, duracaoMinutos: 10 }, agora).erros.map((e) => e.campo)).toEqual(['duracaoMinutos']);
    expect(validarAgendamento({ ...base, duracaoMinutos: 600 }, agora).erros.map((e) => e.campo)).toEqual(['duracaoMinutos']);
  });
});

describe('horariosLivres', () => {
  test('pula os horários ocupados e respeita o fechamento', () => {
    const livres = horariosLivres({
      data: DIA,
      duracaoMinutos: 60,
      ocupados: [{ inicio: EXISTENTE.dataHoraInicio, fim: EXISTENTE.dataHoraFim }],
      funcionamento: FUNCIONAMENTO,
      passo: 30,
    });
    const horas = livres.map((l) => l.horaInicio);
    expect(horas).toContain('09:00');
    expect(horas).not.toContain('09:30');
    expect(horas).not.toContain('10:30');
    expect(horas).toContain('11:00');
    expect(horas[horas.length - 1]).toBe('17:00');
  });

  test('não sugere nada em dia sem atendimento', () => {
    expect(horariosLivres({ data: '2030-03-17', duracaoMinutos: 60, ocupados: [], funcionamento: FUNCIONAMENTO, passo: 30 })).toEqual([]);
  });

  test('converte para o horário de Brasília', () => {
    expect(partesBrasilia(montarDataHora(DIA, '09:30'))).toEqual({ data: DIA, hora: '09:30' });
  });
});

describe('ciclo de vida do atendimento', () => {
  test('Agendado → Confirmado/Cancelado; Confirmado → Realizado/Cancelado; finais não mudam', () => {
    expect(TRANSICOES_ATENDIMENTO).toEqual({
      AGENDADO: ['CONFIRMADO', 'CANCELADO'],
      CONFIRMADO: ['REALIZADO', 'CANCELADO'],
      REALIZADO: [],
      CANCELADO: [],
    });
  });
});

describe('validações de entrada da agenda', () => {
  const {
    validarMudancaStatus, validarFiltrosAgenda, validarConsultaDisponibilidade,
  } = require('../../src/validators/atendimentoValidator');
  const agora = montarDataHora(DIA, '08:00');
  const campos = (r) => r.erros.map((e) => e.campo);

  test('campos obrigatórios do agendamento', () => {
    expect(campos(validarAgendamento({}, agora))).toEqual(['nomeBeneficiario', 'tipoAtendimento', 'sala', 'voluntarioId', 'data', 'horaInicio']);
  });

  test('formatos inválidos de data, hora e voluntário', () => {
    const r = validarAgendamento({
      nomeBeneficiario: 'Ana', tipoAtendimento: 'A', sala: 'S', voluntarioId: 'abc', data: '2030-02-30', horaInicio: '25:00',
    }, agora);
    expect(campos(r)).toEqual(['voluntarioId', 'data', 'horaInicio']);
  });

  test('textos acima do limite são recusados', () => {
    const r = validarAgendamento({
      nomeBeneficiario: 'x'.repeat(151), tipoAtendimento: '   ', sala: 'S', voluntarioId: 1, data: DIA, horaInicio: '10:00',
    }, agora);
    expect(campos(r)).toEqual(['nomeBeneficiario', 'tipoAtendimento']);
  });

  test('status do atendimento', () => {
    expect(validarMudancaStatus({ status: 'confirmado' }).valido).toBe(true);
    expect(campos(validarMudancaStatus({}))).toEqual(['status']);
    expect(campos(validarMudancaStatus({ status: 'ADIADO' }))).toEqual(['status']);
  });

  test('filtros da agenda: datas, intervalo máximo, voluntário e status', () => {
    expect(validarFiltrosAgenda({ dataInicio: DIA, dataFim: '2030-03-20' }).valido).toBe(true);
    expect(campos(validarFiltrosAgenda({ dataInicio: '12/03/2030' }))).toEqual(['dataInicio']);
    expect(campos(validarFiltrosAgenda({ dataInicio: DIA, dataFim: '2030-03-01' }))).toEqual(['dataFim']);
    expect(campos(validarFiltrosAgenda({ dataInicio: DIA, dataFim: '2030-12-31' }))).toEqual(['dataFim']);
    expect(campos(validarFiltrosAgenda({ voluntarioId: 'x', status: 'X' }))).toEqual(['voluntarioId', 'status']);
  });

  test('consulta de disponibilidade exige data e voluntário ou sala', () => {
    expect(validarConsultaDisponibilidade({ data: DIA, sala: 'Sala 1' })).toMatchObject({ valido: true, duracaoMinutos: 60 });
    expect(campos(validarConsultaDisponibilidade({}))).toEqual(['data', 'voluntarioId']);
    expect(campos(validarConsultaDisponibilidade({ data: 'ontem', voluntarioId: '-1' }))).toEqual(['data', 'voluntarioId']);
  });
});
