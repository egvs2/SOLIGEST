// src/validators/relatorioValidator.js
const { CATEGORIAS } = require('../constants/suprimento');

const FORMATOS_ACEITOS = ['json', 'csv', 'pdf'];
const MAX_DIAS_PERIODO = 366;
const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

function dataValidaIso(valor) {
  if (!REGEX_DATA.test(String(valor || '').trim())) return false;
  const [ano, mes, dia] = String(valor).trim().split('-').map(Number);
  const dt = new Date(Date.UTC(ano, mes - 1, dia));
  return dt.getUTCFullYear() === ano && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === dia;
}

function diferencaDias(inicioIso, fimIso) {
  const msDia = 24 * 60 * 60 * 1000;
  return Math.round((new Date(`${fimIso}T00:00:00Z`) - new Date(`${inicioIso}T00:00:00Z`)) / msDia);
}

function validarPeriodoEFormato({ dataInicio, dataFim, formato = 'json', periodoObrigatorio = true } = {}) {
  const erros = [];
  const fmt = String(formato || 'json').trim().toLowerCase();

  if (!FORMATOS_ACEITOS.includes(fmt)) {
    erros.push({ campo: 'formato', mensagem: 'Formato inválido. Valores aceitos: json, csv, pdf.' });
  }

  const temInicio = dataInicio !== undefined && String(dataInicio).trim() !== '';
  const temFim = dataFim !== undefined && String(dataFim).trim() !== '';

  if (periodoObrigatorio && !temInicio) {
    erros.push({ campo: 'dataInicio', mensagem: 'Data inicial é obrigatória.' });
  }
  if (periodoObrigatorio && !temFim) {
    erros.push({ campo: 'dataFim', mensagem: 'Data final é obrigatória.' });
  }

  if (temInicio && !dataValidaIso(dataInicio)) {
    erros.push({ campo: 'dataInicio', mensagem: 'Data inicial inválida. Use o formato YYYY-MM-DD.' });
  }
  if (temFim && !dataValidaIso(dataFim)) {
    erros.push({ campo: 'dataFim', mensagem: 'Data final inválida. Use o formato YYYY-MM-DD.' });
  }

  if (temInicio && temFim && dataValidaIso(dataInicio) && dataValidaIso(dataFim)) {
    const ini = String(dataInicio).trim();
    const fim = String(dataFim).trim();
    if (ini > fim) {
      erros.push({ campo: 'dataFim', mensagem: 'Data final deve ser igual ou posterior à data inicial.' });
    } else if (diferencaDias(ini, fim) > MAX_DIAS_PERIODO) {
      erros.push({ campo: 'dataFim', mensagem: `O período máximo permitido é de ${MAX_DIAS_PERIODO} dias.` });
    }
  }

  return { valido: erros.length === 0, erros, formato: fmt };
}

function validarRelatorioArrecadacao(query = {}) {
  return validarPeriodoEFormato({ ...query, periodoObrigatorio: true });
}

function validarRelatorioEstoque(query = {}) {
  const { valido, erros, formato } = validarPeriodoEFormato({ formato: query.formato, periodoObrigatorio: false });
  if (query.categoria !== undefined && String(query.categoria).trim() !== '') {
    const cat = String(query.categoria).trim().toUpperCase();
    if (!CATEGORIAS[cat]) {
      erros.push({ campo: 'categoria', mensagem: `Categoria inválida. Valores aceitos: ${Object.keys(CATEGORIAS).join(', ')}.` });
    }
  }
  return { valido: erros.length === 0, erros, formato };
}

function validarRelatorioHorasVoluntario(query = {}) {
  const res = validarPeriodoEFormato({ ...query, periodoObrigatorio: true });
  if (query.voluntarioId !== undefined && String(query.voluntarioId).trim() !== '') {
    if (!/^\d+$/.test(String(query.voluntarioId).trim()) || Number(query.voluntarioId) <= 0) {
      res.erros.push({ campo: 'voluntarioId', mensagem: 'ID de voluntário inválido.' });
    }
  }
  return { valido: res.erros.length === 0, erros: res.erros, formato: res.formato };
}

function validarRelatorioAtendimentos(query = {}) {
  const res = validarPeriodoEFormato({ ...query, periodoObrigatorio: true });
  if (query.tipoAtendimento !== undefined && String(query.tipoAtendimento).trim().length > 100) {
    res.erros.push({ campo: 'tipoAtendimento', mensagem: 'Tipo de atendimento deve ter no máximo 100 caracteres.' });
  }
  return { valido: res.erros.length === 0, erros: res.erros, formato: res.formato };
}

module.exports = {
  FORMATOS_ACEITOS,
  MAX_DIAS_PERIODO,
  validarRelatorioArrecadacao,
  validarRelatorioEstoque,
  validarRelatorioHorasVoluntario,
  validarRelatorioAtendimentos,
};