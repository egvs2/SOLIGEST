// Valores fixos do módulo de suprimentos (UC-02).
// No banco ficam os códigos; os rótulos são para exibição no front-end.

const CATEGORIAS = Object.freeze({
  ALIMENTOS: 'Alimentos',
  ROUPAS: 'Roupas',
  REMEDIOS: 'Remédios',
  UTENSILIOS: 'Utensílios',
});

const STATUS_SUPRIMENTO = Object.freeze({
  RECEBIDO: 'Recebido',
  EM_TRIAGEM: 'Em Triagem',
  DISPONIVEL: 'Disponível',
  ENTREGUE: 'Entregue',
  DESCARTADO: 'Descartado/Inapto',
});

const ESTADOS_CONSERVACAO = Object.freeze({
  NOVO: 'Novo',
  BOM: 'Bom',
  REGULAR: 'Regular',
  AVARIADO: 'Avariado',
});

// Categorias em que a data de validade é obrigatória.
const CATEGORIAS_COM_VALIDADE = Object.freeze(['ALIMENTOS', 'REMEDIOS']);



// Máquina de estados do ciclo de vida (o "transicoesPermitidas" da AV2, seção 3.2.2).
// Status atual → lista de status para os quais pode ir. Lista vazia = estado final.
const TRANSICOES_PERMITIDAS = Object.freeze({
  RECEBIDO: Object.freeze(['EM_TRIAGEM']),
  EM_TRIAGEM: Object.freeze(['DISPONIVEL', 'DESCARTADO']),
  DISPONIVEL: Object.freeze(['ENTREGUE']),
  ENTREGUE: Object.freeze([]),
  DESCARTADO: Object.freeze([]),
});

// Status que exigem observação com o motivo (FA-01: vencido ou avariado).
const STATUS_EXIGEM_OBSERVACAO = Object.freeze(['DESCARTADO']);

// Itens que ainda aguardam triagem (informados à parte no saldo do estoque).
const STATUS_AGUARDANDO_TRIAGEM = Object.freeze(['RECEBIDO', 'EM_TRIAGEM']);

// Estados finais: o item já saiu do estoque.
const STATUS_FINAIS = Object.freeze(['ENTREGUE', 'DESCARTADO']);

// Prazo padrão (em dias) do filtro "vence nos próximos N dias".
const ALERTA_VENCIMENTO_DIAS = 30;

module.exports = {
  CATEGORIAS,
  STATUS_SUPRIMENTO,
  ESTADOS_CONSERVACAO,
  CATEGORIAS_COM_VALIDADE,
  TRANSICOES_PERMITIDAS,
  STATUS_EXIGEM_OBSERVACAO,
  STATUS_AGUARDANDO_TRIAGEM,
  STATUS_FINAIS,
  ALERTA_VENCIMENTO_DIAS,
};
