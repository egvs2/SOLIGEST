const {
  CATEGORIAS,
  STATUS_SUPRIMENTO,
  ESTADOS_CONSERVACAO,
  CATEGORIAS_COM_VALIDADE,
  STATUS_EXIGEM_OBSERVACAO,
} = require('../constants/suprimento');
const { hojeIso, dataIsoValida } = require('../utils/data');

const ORDENACOES = ['dataRecebimento', 'dataValidade'];

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim().length > 0;
}

// Aceita o código em qualquer caixa ("alimentos", "Alimentos") e devolve em maiúsculas.
function normalizarCodigo(valor) {
  return typeof valor === 'string' ? valor.trim().toUpperCase() : valor;
}

function inteiroPositivo(valor) {
  if (typeof valor === 'number') return Number.isInteger(valor) && valor > 0;
  return typeof valor === 'string' && /^\d+$/.test(valor.trim()) && Number(valor) > 0;
}

function validarTexto(erros, dados, campo, rotulo, { obrigatorio, max }) {
  const valor = dados[campo];
  if (valor === undefined || valor === null || valor === '') {
    if (obrigatorio) erros.push({ campo, mensagem: `${rotulo} é obrigatório(a).` });
    return;
  }
  if (!textoPreenchido(valor)) {
    erros.push({ campo, mensagem: `${rotulo} deve ser um texto preenchido.` });
  } else if (valor.trim().length > max) {
    erros.push({ campo, mensagem: `${rotulo} deve ter no máximo ${max} caracteres.` });
  }
}

function validarLista(erros, valor, campo, rotulo, lista) {
  const permitidos = Object.keys(lista);
  if (!textoPreenchido(valor)) {
    erros.push({ campo, mensagem: `${rotulo} é obrigatório(a).` });
  } else if (!permitidos.includes(normalizarCodigo(valor))) {
    erros.push({ campo, mensagem: `${rotulo} inválido(a). Valores aceitos: ${permitidos.join(', ')}.` });
  }
}

// Passos 2 a 4 do UC-02 (o "validarValidadeEQuantidade" da AV2, seção 3.2.2).
function validarEntrada(dados = {}) {
  const erros = [];
  const hoje = hojeIso();

  validarLista(erros, dados.categoria, 'categoria', 'Categoria', CATEGORIAS);
  validarTexto(erros, dados, 'descricao', 'Descrição', { obrigatorio: true, max: 150 });

  // FE-01: quantidade menor ou igual a zero é rejeitada.
  if (dados.quantidade === undefined || dados.quantidade === null || dados.quantidade === '') {
    erros.push({ campo: 'quantidade', mensagem: 'Quantidade é obrigatória.' });
  } else if (!inteiroPositivo(dados.quantidade)) {
    erros.push({ campo: 'quantidade', mensagem: 'Quantidade deve ser um número inteiro maior que zero.' });
  }

  validarLista(erros, dados.estadoConservacao, 'estadoConservacao', 'Estado de conservação', ESTADOS_CONSERVACAO);

  if (!textoPreenchido(dados.dataRecebimento)) {
    erros.push({ campo: 'dataRecebimento', mensagem: 'Data de recebimento é obrigatória.' });
  } else if (!dataIsoValida(dados.dataRecebimento.trim())) {
    erros.push({ campo: 'dataRecebimento', mensagem: 'Data de recebimento inválida (use AAAA-MM-DD).' });
  } else if (dados.dataRecebimento.trim() > hoje) {
    erros.push({ campo: 'dataRecebimento', mensagem: 'Data de recebimento não pode ser futura.' });
  }

  const categoria = normalizarCodigo(dados.categoria);
  if (dados.dataValidade === undefined || dados.dataValidade === null || dados.dataValidade === '') {
    if (CATEGORIAS_COM_VALIDADE.includes(categoria)) {
      erros.push({ campo: 'dataValidade', mensagem: `Data de validade é obrigatória para ${CATEGORIAS[categoria]}.` });
    }
  } else if (typeof dados.dataValidade !== 'string' || !dataIsoValida(dados.dataValidade.trim())) {
    erros.push({ campo: 'dataValidade', mensagem: 'Data de validade inválida (use AAAA-MM-DD).' });
  }

  validarTexto(erros, dados, 'localizacaoEstoque', 'Localização no estoque', { obrigatorio: true, max: 100 });
  validarTexto(erros, dados, 'nomeDoador', 'Nome do doador', { obrigatorio: false, max: 150 });

  return { valido: erros.length === 0, erros };
}

// Passo 5 do UC-02 e FA-01. A transição em si é conferida no service (depende do status atual).
function validarMudancaStatus(dados = {}) {
  const erros = [];

  validarLista(erros, dados.status, 'status', 'Status', STATUS_SUPRIMENTO);

  const { observacao } = dados;
  if (observacao !== undefined && observacao !== null && observacao !== '') {
    if (!textoPreenchido(observacao)) {
      erros.push({ campo: 'observacao', mensagem: 'Observação deve ser um texto preenchido.' });
    } else if (observacao.trim().length > 255) {
      erros.push({ campo: 'observacao', mensagem: 'Observação deve ter no máximo 255 caracteres.' });
    }
  } else if (STATUS_EXIGEM_OBSERVACAO.includes(normalizarCodigo(dados.status))) {
    erros.push({ campo: 'observacao', mensagem: 'Informe o motivo do descarte (por exemplo, vencido ou avariado).' });
  }

  return { valido: erros.length === 0, erros };
}

// Filtros da listagem: valores fora da lista devolvem 400 em vez de uma lista vazia.
function validarFiltros(filtros = {}) {
  const erros = [];
  const opcional = (valor) => valor !== undefined && valor !== '';

  if (opcional(filtros.categoria) && !Object.keys(CATEGORIAS).includes(normalizarCodigo(filtros.categoria))) {
    erros.push({ campo: 'categoria', mensagem: `Categoria inválida. Valores aceitos: ${Object.keys(CATEGORIAS).join(', ')}.` });
  }
  if (opcional(filtros.status) && !Object.keys(STATUS_SUPRIMENTO).includes(normalizarCodigo(filtros.status))) {
    erros.push({ campo: 'status', mensagem: `Status inválido. Valores aceitos: ${Object.keys(STATUS_SUPRIMENTO).join(', ')}.` });
  }
  if (opcional(filtros.venceEmDias) && !(/^\d+$/.test(String(filtros.venceEmDias)) && Number(filtros.venceEmDias) <= 3650)) {
    erros.push({ campo: 'venceEmDias', mensagem: 'venceEmDias deve ser um número inteiro entre 0 e 3650.' });
  }
  if (opcional(filtros.ordenarPor) && !ORDENACOES.includes(filtros.ordenarPor)) {
    erros.push({ campo: 'ordenarPor', mensagem: `Ordenação inválida. Valores aceitos: ${ORDENACOES.join(', ')}.` });
  }
  if (opcional(filtros.ordem) && !['ASC', 'DESC'].includes(normalizarCodigo(filtros.ordem))) {
    erros.push({ campo: 'ordem', mensagem: 'Ordem inválida. Valores aceitos: asc, desc.' });
  }

  return { valido: erros.length === 0, erros };
}

module.exports = {
  validarEntrada,
  validarMudancaStatus,
  validarFiltros,
  normalizarCodigo,
};
