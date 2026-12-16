const { Op, fn, col, literal } = require('sequelize');
const BaseRepository = require('./BaseRepository');
const { AtendimentoSocial, Voluntario } = require('../models');
const { STATUS_QUE_OCUPAM_HORARIO } = require('../constants/atendimento');

const INCLUDE_VOLUNTARIO = {
  model: Voluntario,
  as: 'voluntario',
  attributes: ['id', 'nomeCompleto', 'status'],
};

const CAMPOS_OCUPACAO = ['id', 'dataHoraInicio', 'dataHoraFim', 'voluntarioId', 'sala', 'status'];

class AtendimentoRepository extends BaseRepository {
  constructor() {
    super(AtendimentoSocial);
  }

  async buscarDetalhado(id, opcoes = {}) {
    return this.modelo.findByPk(id, { include: [INCLUDE_VOLUNTARIO], ...opcoes });
  }

  // Trava o atendimento até o fim da transação (mudança de status e reagendamento).
  async buscarParaAtualizar(id, transaction) {
    return this.modelo.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
  }

  async buscarVoluntario(id) {
    return Voluntario.findByPk(id, { attributes: ['id', 'nomeCompleto', 'status'] });
  }

  // Trava o voluntário: agendamentos simultâneos do mesmo voluntário passam um de cada vez.
  async travarVoluntario(id, transaction) {
    return Voluntario.findByPk(id, {
      attributes: ['id', 'nomeCompleto', 'status'],
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
  }

  // Atendimentos que ocupam horário (não cancelados) e se sobrepõem ao intervalo,
  // do voluntário e/ou da sala. Duas consultas, cada uma pelo seu índice
  // (voluntario_id + início e sala + início).
  //
  // Com transaction, a leitura é FOR UPDATE: o InnoDB trava também o "vão" do índice,
  // e um agendamento concorrente na mesma sala e faixa de horário fica bloqueado até
  // esta transação terminar (ou é abortado por deadlock e repetido pelo service).
  async buscarOcupacoes({ inicio, fim, voluntarioId, sala }, transaction) {
    const base = {
      status: { [Op.in]: STATUS_QUE_OCUPAM_HORARIO },
      dataHoraInicio: { [Op.lt]: fim },
      dataHoraFim: { [Op.gt]: inicio },
    };
    const opcoes = { attributes: CAMPOS_OCUPACAO, raw: true, order: [['dataHoraInicio', 'ASC']] };
    if (transaction) Object.assign(opcoes, { transaction, lock: transaction.LOCK.UPDATE });

    const [doVoluntario, daSala] = await Promise.all([
      voluntarioId ? this.modelo.findAll({ ...opcoes, where: { ...base, voluntarioId } }) : [],
      sala ? this.modelo.findAll({ ...opcoes, where: { ...base, sala } }) : [],
    ]);

    const unicos = new Map([...doVoluntario, ...daSala].map((a) => [a.id, a]));
    return [...unicos.values()];
  }

  // Voluntários ativos sem atendimento no intervalo (sugestão do FA-01).
  async voluntariosAtivosLivres({ inicio, fim, excetoId, limite = 10 }) {
    const ocupados = await this.modelo.findAll({
      attributes: ['voluntarioId'],
      where: {
        status: { [Op.in]: STATUS_QUE_OCUPAM_HORARIO },
        dataHoraInicio: { [Op.lt]: fim },
        dataHoraFim: { [Op.gt]: inicio },
      },
      group: ['voluntarioId'],
      raw: true,
    });
    const idsOcupados = ocupados.map((o) => o.voluntarioId);
    if (excetoId) idsOcupados.push(Number(excetoId));

    return Voluntario.findAll({
      attributes: ['id', 'nomeCompleto', 'areaAtuacao'],
      where: { status: 'ATIVO', ...(idsOcupados.length && { id: { [Op.notIn]: idsOcupados } }) },
      order: [['nomeCompleto', 'ASC']],
      limit: limite,
    });
  }

  // Agenda: atendimentos que tocam o intervalo [inicio, fim), em ordem cronológica.
  async listarAgenda({ inicio, fim, voluntarioId, sala, status }) {
    const where = { dataHoraInicio: { [Op.lt]: fim }, dataHoraFim: { [Op.gt]: inicio } };
    if (voluntarioId) where.voluntarioId = voluntarioId;
    if (sala) where.sala = sala;
    if (status) where.status = status;

    return this.modelo.findAll({
      where,
      include: [INCLUDE_VOLUNTARIO],
      order: [['dataHoraInicio', 'ASC'], ['id', 'ASC']],
    });
  }

  // Horas acumuladas por voluntário: só atendimentos REALIZADOS contam (usado na fase 08).
  async horasRealizadasPorVoluntario({ inicio, fim } = {}) {
    const where = { status: 'REALIZADO' };
    if (inicio) where.dataHoraInicio = { [Op.gte]: inicio };
    if (fim) where.dataHoraFim = { ...(where.dataHoraFim || {}), [Op.lte]: fim };

    return this.modelo.findAll({
      attributes: [
        'voluntarioId',
        [fn('COUNT', col('AtendimentoSocial.id')), 'atendimentos'],
        [literal('ROUND(SUM(TIMESTAMPDIFF(MINUTE, `AtendimentoSocial`.`data_hora_inicio`, `AtendimentoSocial`.`data_hora_fim`)) / 60, 2)'), 'horas'],
      ],
      where,
      include: [{ model: Voluntario, as: 'voluntario', attributes: ['nomeCompleto'] }],
      group: ['voluntarioId', 'voluntario.id'],
      raw: true,
      nest: true,
    });
  }
  async contarPorIntervaloEStatus({ inicio, fim, status }) {
  const where = {
    dataHoraInicio: { [Op.gte]: inicio, [Op.lt]: fim },
  };
  if (Array.isArray(status)) {
    where.status = { [Op.in]: status };
  } else if (status) {
    where.status = status;
  }
  return this.modelo.count({ where });
}

async relatorioRealizados({ inicio, fim, tipoAtendimento }) {
  const where = {
    status: 'REALIZADO',
    dataHoraInicio: { [Op.gte]: inicio },
    dataHoraFim: { [Op.lte]: fim },
  };
  if (tipoAtendimento) {
    const termo = String(tipoAtendimento).trim().replace(/[\\%_]/g, '\\$&');
    where.tipoAtendimento = { [Op.like]: `%${termo}%` };
  }

  const [porTipo, porVoluntario] = await Promise.all([
    this.modelo.findAll({
      attributes: [
        'tipoAtendimento',
        [fn('COUNT', col('id')), 'quantidade'],
      ],
      where,
      group: ['tipoAtendimento'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      raw: true,
    }),
    this.modelo.findAll({
      attributes: [
        'voluntarioId',
        [fn('COUNT', col('AtendimentoSocial.id')), 'quantidade'],
      ],
      where,
      include: [{ model: Voluntario, as: 'voluntario', attributes: ['nomeCompleto'] }],
      group: ['voluntarioId', 'voluntario.id'],
      order: [[fn('COUNT', col('AtendimentoSocial.id')), 'DESC']],
      raw: true,
      nest: true,
    }),
  ]);

  return {
    porTipo: porTipo.map((t) => ({
      tipoAtendimento: t.tipoAtendimento,
      quantidade: Number(t.quantidade || 0),
    })),
    porVoluntario: porVoluntario.map((v) => ({
      voluntarioId: v.voluntarioId,
      nomeVoluntario: v.voluntario?.nomeCompleto || `Voluntario #${v.voluntarioId}`,
      quantidade: Number(v.quantidade || 0),
    })),
  };
}
}

module.exports = new AtendimentoRepository();
