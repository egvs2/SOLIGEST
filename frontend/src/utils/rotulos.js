// frontend/src/utils/rotulos.js
// Os códigos vêm do back-end (src/constants). Aqui ficam só os rótulos e as cores de exibição.

export const CATEGORIAS = {
  ALIMENTOS: 'Alimentos',
  ROUPAS: 'Roupas',
  REMEDIOS: 'Remédios',
  UTENSILIOS: 'Utensílios',
};

// Categorias em que a validade é obrigatória (mesma regra do back-end).
export const CATEGORIAS_COM_VALIDADE = ['ALIMENTOS', 'REMEDIOS'];

export const ESTADOS_CONSERVACAO = {
  NOVO: 'Novo',
  BOM: 'Bom',
  REGULAR: 'Regular',
  AVARIADO: 'Avariado',
};

export const STATUS_SUPRIMENTO = {
  RECEBIDO: { rotulo: 'Recebido', classe: 'badge-amber' },
  EM_TRIAGEM: { rotulo: 'Em Triagem', classe: 'badge-amber' },
  DISPONIVEL: { rotulo: 'Disponível', classe: 'badge-green' },
  ENTREGUE: { rotulo: 'Entregue', classe: 'badge-neutral' },
  DESCARTADO: { rotulo: 'Descartado/Inapto', classe: 'badge-red' },
};

export const STATUS_ATENDIMENTO = {
  AGENDADO: { rotulo: 'Agendado', classe: 'badge-amber', evento: 'evento-agendado' },
  CONFIRMADO: { rotulo: 'Confirmado', classe: 'badge-green', evento: 'evento-confirmado' },
  REALIZADO: { rotulo: 'Realizado', classe: 'badge-blue', evento: 'evento-realizado' },
  CANCELADO: { rotulo: 'Cancelado', classe: 'badge-red', evento: 'evento-cancelado' },
};

export const FORMAS_PAGAMENTO = {
  PIX: 'PIX',
  TRANSFERENCIA: 'Transferência',
  BOLETO: 'Boleto',
};

export const STATUS_DOACAO = {
  CONFIRMADA: { rotulo: 'Confirmada', classe: 'badge-green' },
  ESTORNADA: { rotulo: 'Estornada', classe: 'badge-red' },
};

export const STATUS_VOLUNTARIO = {
  ATIVO: { rotulo: 'Ativo', classe: 'badge-green' },
  INATIVO: { rotulo: 'Inativo', classe: 'badge-neutral' },
};

// Opções sugeridas nos formulários (o back-end aceita texto livre nesses campos).
export const AREAS_ATUACAO = [
  'Assistência Social',
  'Psicologia',
  'Orientação Jurídica',
  'Logística',
  'Triagem de doações',
  'Apoio administrativo',
];

export const TIPOS_ATENDIMENTO = [
  'Acolhimento social',
  'Orientação familiar',
  'Orientação jurídica',
  'Acolhimento psicológico',
];

export const SALAS = ['Sala 1', 'Sala 2', 'Sala 3'];

export function rotuloStatus(mapa, codigo) {
  return mapa[codigo] || { rotulo: codigo, classe: 'badge-neutral' };
}
