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

module.exports = { CATEGORIAS, STATUS_SUPRIMENTO, ESTADOS_CONSERVACAO, CATEGORIAS_COM_VALIDADE };
