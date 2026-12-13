'use strict';

// Dados de exemplo para desenvolvimento. Não roda em produção.
// O seed de atendimentos será criado quando existirem voluntários (parte do Emerson).

const DESCRICOES = ['Arroz 5kg (demo)', 'Feijão 1kg (demo)', 'Casaco infantil (demo)', 'Dipirona 500mg (demo)', 'Kit panelas (demo)', 'Leite em pó (demo)'];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV === 'production') return;

    const agora = new Date();
    const suprimentos = [
      { categoria: 'ALIMENTOS', descricao: DESCRICOES[0], quantidade: 20, estado_conservacao: 'NOVO', data_validade: '2027-06-30', data_recebimento: '2026-12-01', localizacao_estoque: 'Prateleira A1', nome_doador: 'Mercado Bom Preço', status: 'DISPONIVEL' },
      { categoria: 'ALIMENTOS', descricao: DESCRICOES[1], quantidade: 35, estado_conservacao: 'NOVO', data_validade: '2027-03-15', data_recebimento: '2026-12-05', localizacao_estoque: 'Prateleira A2', nome_doador: null, status: 'EM_TRIAGEM' },
      { categoria: 'ROUPAS', descricao: DESCRICOES[2], quantidade: 12, estado_conservacao: 'BOM', data_validade: null, data_recebimento: '2026-12-08', localizacao_estoque: 'Arara B1', nome_doador: 'Ana Souza', status: 'RECEBIDO' },
      { categoria: 'REMEDIOS', descricao: DESCRICOES[3], quantidade: 50, estado_conservacao: 'NOVO', data_validade: '2026-11-30', data_recebimento: '2026-12-02', localizacao_estoque: 'Armário C1', nome_doador: null, status: 'DESCARTADO' },
      { categoria: 'UTENSILIOS', descricao: DESCRICOES[4], quantidade: 3, estado_conservacao: 'REGULAR', data_validade: null, data_recebimento: '2026-11-20', localizacao_estoque: 'Depósito D1', nome_doador: null, status: 'ENTREGUE' },
      { categoria: 'ALIMENTOS', descricao: DESCRICOES[5], quantidade: 8, estado_conservacao: 'NOVO', data_validade: '2026-12-28', data_recebimento: '2026-12-10', localizacao_estoque: 'Prateleira A3', nome_doador: null, status: 'DISPONIVEL' },
    ].map((s) => ({ ...s, created_at: agora, updated_at: agora }));

    await queryInterface.bulkInsert('suprimentos', suprimentos);

    // Histórico coerente com o status final de cada item.
    const caminhos = {
      RECEBIDO: ['RECEBIDO'],
      EM_TRIAGEM: ['RECEBIDO', 'EM_TRIAGEM'],
      DISPONIVEL: ['RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL'],
      ENTREGUE: ['RECEBIDO', 'EM_TRIAGEM', 'DISPONIVEL', 'ENTREGUE'],
      DESCARTADO: ['RECEBIDO', 'EM_TRIAGEM', 'DESCARTADO'],
    };

    const [inseridos] = await queryInterface.sequelize.query(
      'SELECT id, status FROM suprimentos WHERE descricao IN (:descricoes)',
      { replacements: { descricoes: DESCRICOES } },
    );

    const historico = inseridos.flatMap(({ id, status }) => caminhos[status].map((novo, i, lista) => ({
      suprimento_id: id,
      status_anterior: i === 0 ? null : lista[i - 1],
      status_novo: novo,
      gestor_id: null,
      observacao: novo === 'DESCARTADO' ? 'Item vencido (demo)' : null,
      created_at: agora,
    })));

    await queryInterface.bulkInsert('historico_status_suprimentos', historico);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      'DELETE h FROM historico_status_suprimentos h JOIN suprimentos s ON s.id = h.suprimento_id WHERE s.descricao IN (:descricoes)',
      { replacements: { descricoes: DESCRICOES } },
    );
    await queryInterface.bulkDelete('suprimentos', { descricao: DESCRICOES });
  },
};
