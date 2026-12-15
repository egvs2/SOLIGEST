const doacaoRepository = require('../repositories/DoacaoRepository');
const { FORMAS_PAGAMENTO, STATUS_DOACAO } = require('../constants/doacao');
const { validarNovaDoacao, validarEstornoDoacao } = require('../validators/doacaoValidator');
const AppError = require('../utils/AppError');

const NOME_ONG = process.env.ONG_NOME || 'SoliGest — Gestão Solidária';

function formatarDoacao(doacao) {
  const dados = doacao.toJSON ? doacao.toJSON() : { ...doacao };
  if (dados.anonima) {
    dados.nomeDoador = null;
  }
  return dados;
}

function escaparTextoPdf(texto) {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function gerarPdfComprovante(comprovante) {
  const linhas = [
    `${comprovante.organizacao}`,
    'COMPROVANTE DE DOACAO FINANCEIRA',
    '------------------------------------------------------------',
    `Numero do Registro: #${comprovante.numeroRegistro}`,
    `Data da Doacao: ${comprovante.dataDoacao}`,
    `Valor Recebido: R$ ${Number(comprovante.valor).toFixed(2).replace('.', ',')}`,
    `Forma de Pagamento: ${comprovante.formaPagamentoDescricao}`,
    `Doador: ${comprovante.anonima ? 'Anonimo' : comprovante.nomeDoador || 'Nao informado'}`,
    `Referencia: ${comprovante.referenciaComprovante || 'N/A'}`,
    `Status: ${comprovante.statusDescricao}`,
    `Emitido em: ${comprovante.emitidoEm}`,
  ];

  const comandosTexto = linhas
    .map((linha, idx) => `1 0 0 1 50 ${760 - idx * 22} Tm (${escaparTextoPdf(linha)}) Tj`)
    .join('\n');

  const conteudo = `BT\n/F1 12 Tf\n${comandosTexto}\nET`;
  const objetos = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj',
    `4 0 obj\n<< /Length ${Buffer.byteLength(conteudo, 'utf8')} >>\nstream\n${conteudo}\nendstream\nendobj`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objetos) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objetos.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return Buffer.from(pdf, 'utf8');
}

class DoacaoService {
  async registrar(dados, gestorId) {
    const { valido, erros } = validarNovaDoacao(dados);
    if (!valido) {
      throw AppError.validacao(erros);
    }

    const anonima = Boolean(dados.anonima);
    const valorFormatado = Number(String(dados.valor).trim().replace(',', '.')).toFixed(2);
    const nomeDoador =
      !anonima && typeof dados.nomeDoador === 'string' && dados.nomeDoador.trim()
        ? dados.nomeDoador.trim()
        : null;
    const referenciaComprovante =
      typeof dados.referenciaComprovante === 'string' && dados.referenciaComprovante.trim()
        ? dados.referenciaComprovante.trim()
        : null;

    const criada = await doacaoRepository.criar({
      valor: valorFormatado,
      dataDoacao: dados.dataDoacao.trim(),
      formaPagamento: dados.formaPagamento.trim().toUpperCase(),
      anonima,
      nomeDoador,
      referenciaComprovante,
      gestorId: gestorId || null,
      status: 'CONFIRMADA',
    });

    const completa = await doacaoRepository.buscarDetalhadoPorId(criada.id);
    return formatarDoacao(completa || criada);
  }

  async listar({ pagina = 1, limite = 10, dataInicio, dataFim, formaPagamento, anonima, status } = {}) {
    const paginaNum = Math.max(1, Number(pagina) || 1);
    const limiteNum = Math.min(100, Math.max(1, Number(limite) || 10));

    const resultado = await doacaoRepository.listarFiltrado({
      pagina: paginaNum,
      limite: limiteNum,
      dataInicio,
      dataFim,
      formaPagamento,
      anonima,
      status,
    });

    return {
      ...resultado,
      itens: resultado.itens.map(formatarDoacao),
    };
  }

  async buscarPorId(id) {
    const doacao = await doacaoRepository.buscarDetalhadoPorId(id);
    if (!doacao) {
      throw AppError.naoEncontrado('Doação financeira não encontrada.');
    }
    return formatarDoacao(doacao);
  }

  async estornar(id, dados) {
    const doacao = await doacaoRepository.buscarDetalhadoPorId(id);
    if (!doacao) {
      throw AppError.naoEncontrado('Doação financeira não encontrada.');
    }

    if (doacao.status === 'ESTORNADA') {
      throw AppError.regraNegocio('Esta doação já foi estornada.');
    }

    const { valido, erros } = validarEstornoDoacao(dados);
    if (!valido) {
      throw AppError.validacao(erros);
    }

    await doacao.update({
      status: 'ESTORNADA',
      motivoEstorno: dados.motivoEstorno.trim(),
    });

    return formatarDoacao(doacao);
  }

  async emitirComprovante(id, formato = 'json') {
    const doacao = await this.buscarPorId(id);

    const comprovante = {
      numeroRegistro: doacao.id,
      organizacao: NOME_ONG,
      dataDoacao: doacao.dataDoacao,
      valor: doacao.valor,
      formaPagamento: doacao.formaPagamento,
      formaPagamentoDescricao: FORMAS_PAGAMENTO[doacao.formaPagamento] || doacao.formaPagamento,
      anonima: doacao.anonima,
      ...(doacao.anonima ? {} : { nomeDoador: doacao.nomeDoador }),
      referenciaComprovante: doacao.referenciaComprovante,
      status: doacao.status,
      statusDescricao: STATUS_DOACAO[doacao.status] || doacao.status,
      emitidoEm: new Date().toISOString(),
    };

    if (String(formato).toLowerCase() === 'pdf') {
      return {
        tipo: 'pdf',
        arquivo: `comprovante-doacao-${doacao.id}.pdf`,
        buffer: gerarPdfComprovante(comprovante),
      };
    }

    return {
      tipo: 'json',
      comprovante,
    };
  }
}

module.exports = new DoacaoService();