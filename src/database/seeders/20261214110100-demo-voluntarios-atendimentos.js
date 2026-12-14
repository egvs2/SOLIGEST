'use strict';

// Dados de exemplo para desenvolvimento. Não roda em produção.
// Os nomes têm "(demo)" para o desfazer apagar só estes registros.

// CPFs gerados para teste (dígitos verificadores válidos, sem dono real conhecido).
const VOLUNTARIOS = [
  { nome_completo: 'Maria Oliveira (demo)', cpf: '52998224725', email: 'maria.demo@soligest.local', telefone: '82999990001', disponibilidade: 'segunda a sexta, manhã', area_atuacao: 'Psicologia', status: 'ATIVO' },
  { nome_completo: 'João Santos (demo)', cpf: '16899535009', email: 'joao.demo@soligest.local', telefone: '82999990002', disponibilidade: 'terça e quinta, tarde', area_atuacao: 'Assistência Social', status: 'ATIVO' },
  { nome_completo: 'Carla Lima (demo)', cpf: '11144477735', email: 'carla.demo@soligest.local', telefone: '82999990003', disponibilidade: 'sábados, manhã', area_atuacao: 'Orientação Jurídica', status: 'INATIVO' },
];
const NOMES = VOLUNTARIOS.map((v) => v.nome_completo);

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') return;

    const agora = new Date();
    await queryInterface.bulkInsert('voluntarios', VOLUNTARIOS.map((v) => ({ ...v, created_at: agora, updated_at: agora })));

    const [inseridos] = await queryInterface.sequelize.query(
      'SELECT id, nome_completo FROM voluntarios WHERE nome_completo IN (:nomes)',
      { replacements: { nomes: NOMES } },
    );
    const idPorNome = Object.fromEntries(inseridos.map((v) => [v.nome_completo, v.id]));

    const atendimento = (voluntario, inicio, fim, extras) => ({
      voluntario_id: idPorNome[voluntario],
      data_hora_inicio: new Date(inicio),
      data_hora_fim: new Date(fim),
      observacoes: null,
      created_at: agora,
      updated_at: agora,
      ...extras,
    });

    await queryInterface.bulkInsert('atendimentos_sociais', [
      atendimento(NOMES[0], '2026-12-15T09:00:00-03:00', '2026-12-15T10:00:00-03:00', { nome_beneficiario: 'Beneficiário A (demo)', tipo_atendimento: 'Acolhimento psicológico', sala: 'Sala 1', status: 'AGENDADO' }),
      atendimento(NOMES[0], '2026-12-15T10:00:00-03:00', '2026-12-15T11:00:00-03:00', { nome_beneficiario: 'Beneficiário B (demo)', tipo_atendimento: 'Acolhimento psicológico', sala: 'Sala 1', status: 'CONFIRMADO' }),
      atendimento(NOMES[1], '2026-12-10T14:00:00-03:00', '2026-12-10T15:00:00-03:00', { nome_beneficiario: 'Beneficiário C (demo)', tipo_atendimento: 'Orientação social', sala: 'Sala 2', status: 'REALIZADO', observacoes: 'Encaminhado ao CRAS (demo)' }),
      atendimento(NOMES[1], '2026-12-11T14:00:00-03:00', '2026-12-11T15:00:00-03:00', { nome_beneficiario: 'Beneficiário D (demo)', tipo_atendimento: 'Orientação social', sala: 'Sala 2', status: 'CANCELADO' }),
    ]);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'DELETE a FROM atendimentos_sociais a JOIN voluntarios v ON v.id = a.voluntario_id WHERE v.nome_completo IN (:nomes)',
      { replacements: { nomes: NOMES } },
    );
    await queryInterface.bulkDelete('voluntarios', { nome_completo: NOMES });
  },
};
