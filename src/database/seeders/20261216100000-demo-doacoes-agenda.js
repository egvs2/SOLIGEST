'use strict';

// Dados de demonstração para a apresentação (fase 11). Não roda em produção.
// As datas são relativas ao dia em que o seed roda, para o dashboard, a agenda e os
// relatórios do mês nunca aparecerem vazios. Depende dos voluntários "(demo)" do seed anterior.
// Marcas para o desfazer: doações com referência "DEMO-" e beneficiários com "(demo)".

const PREFIXO_REFERENCIA = 'DEMO-';
const BENEFICIARIO_DEMO = '% (demo agenda)';

// Data AAAA-MM-DD no fuso de Brasília, deslocada em "dias".
function dataRelativa(dias) {
  const d = new Date(Date.now() + dias * 86400000);
  return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
}

// Próximo dia útil (seg–sex) a partir do deslocamento indicado, andando na direção do sinal.
function diaUtil(dias) {
  const passo = dias < 0 ? -1 : 1;
  let desloc = dias;
  for (;;) {
    const data = dataRelativa(desloc);
    const diaSemana = new Date(`${data}T12:00:00-03:00`).getDay();
    if (diaSemana !== 0 && diaSemana !== 6) return data;
    desloc += passo;
  }
}

const DOACOES = [
  { dias: -58, valor: '500.00', forma: 'TRANSFERENCIA', doador: 'Mercadinho Bom Preço' },
  { dias: -45, valor: '120.00', forma: 'PIX', doador: null },
  { dias: -40, valor: '80.00', forma: 'PIX', doador: 'Ana Beatriz Costa' },
  { dias: -31, valor: '1500.00', forma: 'BOLETO', doador: 'Associação Comercial do Bairro' },
  { dias: -20, valor: '60.00', forma: 'PIX', doador: null },
  { dias: -12, valor: '250.00', forma: 'TRANSFERENCIA', doador: 'Paróquia São José' },
  { dias: -9, valor: '250.00', forma: 'TRANSFERENCIA', doador: 'Paróquia São José', estorno: 'Lançamento duplicado da doação anterior' },
  { dias: -6, valor: '45.50', forma: 'PIX', doador: null },
  { dias: -3, valor: '300.00', forma: 'PIX', doador: 'Carlos Eduardo Lima' },
  { dias: 0, valor: '100.00', forma: 'PIX', doador: null },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') return;
    const agora = new Date();

    const [[gestor]] = await queryInterface.sequelize.query('SELECT id FROM gestores ORDER BY id LIMIT 1');
    await queryInterface.bulkInsert(
      'doacoes_financeiras',
      DOACOES.map((d, i) => ({
        valor: d.valor,
        data_doacao: dataRelativa(d.dias),
        forma_pagamento: d.forma,
        anonima: d.doador === null,
        nome_doador: d.doador,
        referencia_comprovante: `${PREFIXO_REFERENCIA}${String(i + 1).padStart(3, '0')}`,
        gestor_id: gestor ? gestor.id : null,
        status: d.estorno ? 'ESTORNADA' : 'CONFIRMADA',
        motivo_estorno: d.estorno || null,
        created_at: agora,
        updated_at: agora,
      })),
    );

    // Agenda: só com os voluntários ativos de demonstração. Os horários evitam os do seed
    // anterior (Maria e a Sala 1 das 09h às 11h, João e a Sala 2 das 14h às 15h, em datas fixas), para não criar choque de horário
    // em nenhum dia em que este seed rodar.
    const [voluntarios] = await queryInterface.sequelize.query(
      "SELECT id, nome_completo FROM voluntarios WHERE nome_completo LIKE '%(demo)' AND status = 'ATIVO' ORDER BY id",
    );
    if (voluntarios.length < 2) return;
    const [maria, joao] = voluntarios;

    const atendimento = (voluntario, data, inicio, fim, sala, extras) => ({
      voluntario_id: voluntario.id,
      data_hora_inicio: new Date(`${data}T${inicio}:00-03:00`),
      data_hora_fim: new Date(`${data}T${fim}:00-03:00`),
      sala,
      observacoes: null,
      created_at: agora,
      updated_at: agora,
      ...extras,
    });

    const passado1 = diaUtil(-14);
    const passado2 = diaUtil(-7);
    const ontem = diaUtil(-1);
    const proximo1 = diaUtil(1);
    const proximo2 = diaUtil(2);
    const proximo3 = diaUtil(5);

    await queryInterface.bulkInsert('atendimentos_sociais', [
      // Realizados: entram no relatório de horas e de atendimentos realizados.
      atendimento(maria, passado1, '11:00', '12:00', 'Sala 3', { nome_beneficiario: 'Família Souza (demo agenda)', tipo_atendimento: 'Acolhimento psicológico', status: 'REALIZADO' }),
      atendimento(joao, passado1, '15:30', '17:00', 'Sala 2', { nome_beneficiario: 'Sr. Antônio (demo agenda)', tipo_atendimento: 'Orientação social', status: 'REALIZADO', observacoes: 'Encaminhado para o CRAS' }),
      atendimento(maria, passado2, '13:00', '14:00', 'Sala 3', { nome_beneficiario: 'Dona Lúcia (demo agenda)', tipo_atendimento: 'Acolhimento psicológico', status: 'REALIZADO' }),
      atendimento(joao, ontem, '08:30', '09:30', 'Sala 2', { nome_beneficiario: 'Família Santos (demo agenda)', tipo_atendimento: 'Cadastro em programa social', status: 'REALIZADO' }),
      atendimento(joao, ontem, '15:00', '16:00', 'Sala 2', { nome_beneficiario: 'Sra. Rita (demo agenda)', tipo_atendimento: 'Orientação social', status: 'CANCELADO', observacoes: 'Beneficiária não compareceu' }),
      // Próximos dias: agenda da semana preenchida.
      atendimento(maria, proximo1, '15:00', '16:00', 'Sala 3', { nome_beneficiario: 'Jovem Pedro (demo agenda)', tipo_atendimento: 'Acolhimento psicológico', status: 'CONFIRMADO' }),
      atendimento(joao, proximo1, '10:00', '11:00', 'Sala 2', { nome_beneficiario: 'Família Pereira (demo agenda)', tipo_atendimento: 'Orientação social', status: 'AGENDADO' }),
      atendimento(maria, proximo2, '14:00', '15:00', 'Sala 3', { nome_beneficiario: 'Sra. Joana (demo agenda)', tipo_atendimento: 'Acolhimento psicológico', status: 'AGENDADO' }),
      atendimento(joao, proximo3, '16:00', '17:30', 'Sala 1', { nome_beneficiario: 'Sr. Francisco (demo agenda)', tipo_atendimento: 'Cadastro em programa social', status: 'AGENDADO' }),
    ]);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DELETE FROM atendimentos_sociais WHERE nome_beneficiario LIKE :marca', {
      replacements: { marca: BENEFICIARIO_DEMO },
    });
    await queryInterface.sequelize.query('DELETE FROM doacoes_financeiras WHERE referencia_comprovante LIKE :marca', {
      replacements: { marca: `${PREFIXO_REFERENCIA}%` },
    });
  },
};
