// Valores fixos do módulo de doações financeiras (RF-02).
// No banco ficam os códigos; os rótulos são para exibição no front-end.

const FORMAS_PAGAMENTO = Object.freeze({
  PIX: 'PIX',
  TRANSFERENCIA: 'Transferência',
  BOLETO: 'Boleto',
});

// Correção de doação é feita por estorno, nunca por exclusão (PLANNER, fase 07).
const STATUS_DOACAO = Object.freeze({
  CONFIRMADA: 'Confirmada',
  ESTORNADA: 'Estornada',
});

module.exports = { FORMAS_PAGAMENTO, STATUS_DOACAO };
