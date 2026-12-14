const voluntarioRepository = require('../repositories/VoluntarioRepository');
const { normalizarCpf, mascararCpf } = require('../utils/cpf');
const { validarDadosVoluntario, validarStatusVoluntario } = require('../validators/voluntarioValidator');
const AppError = require('../utils/AppError');

function formatarVoluntario(voluntario, { mascarar = false } = {}) {
  const dados = voluntario.toJSON ? voluntario.toJSON() : { ...voluntario };
  if (mascarar) {
    dados.cpf = mascararCpf(dados.cpf);
  }
  return dados;
}

class VoluntarioService {
  async cadastrar(dados) {
    const { valido, erros } = validarDadosVoluntario(dados);
    if (!valido) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', erros);
    }

    const cpfLimpo = normalizarCpf(dados.cpf);
    const existente = await voluntarioRepository.buscarPorCpf(cpfLimpo);
    if (existente) {
      throw new AppError('Voluntário já possui cadastro.', 409, 'CONFLITO', [
        { campo: 'cpf', mensagem: 'Voluntário já possui cadastro.' },
      ]);
    }

    const criado = await voluntarioRepository.criar({
      nomeCompleto: dados.nomeCompleto.trim(),
      cpf: cpfLimpo,
      email: dados.email.trim().toLowerCase(),
      telefone: dados.telefone.trim(),
      disponibilidade: dados.disponibilidade.trim(),
      areaAtuacao: dados.areaAtuacao.trim(),
      status: 'ATIVO',
    });

    return formatarVoluntario(criado, { mascarar: false });
  }

  async listar({ pagina = 1, limite = 10, status = 'ATIVO', areaAtuacao, nome } = {}) {
    const paginaNum = Math.max(1, Number(pagina) || 1);
    const limiteNum = Math.min(100, Math.max(1, Number(limite) || 10));

    const resultado = await voluntarioRepository.listarFiltrado({
      pagina: paginaNum,
      limite: limiteNum,
      status: status ? String(status).toUpperCase() : 'ATIVO',
      areaAtuacao,
      nome,
    });

    return {
      ...resultado,
      itens: resultado.itens.map((item) => formatarVoluntario(item, { mascarar: true })),
    };
  }

  async buscarPorId(id) {
    const voluntario = await voluntarioRepository.buscarPorId(id);
    if (!voluntario) {
      throw AppError.naoEncontrado('Voluntário não encontrado.');
    }
    return formatarVoluntario(voluntario, { mascarar: false });
  }

  async atualizar(id, dados) {
    const voluntario = await voluntarioRepository.buscarPorId(id);
    if (!voluntario) {
      throw AppError.naoEncontrado('Voluntário não encontrado.');
    }

    const { valido, erros } = validarDadosVoluntario(dados);
    if (!valido) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', erros);
    }

    const cpfLimpo = normalizarCpf(dados.cpf);
    if (cpfLimpo !== voluntario.cpf) {
      const duplicado = await voluntarioRepository.buscarPorCpf(cpfLimpo, voluntario.id);
      if (duplicado) {
        throw new AppError('Voluntário já possui cadastro.', 409, 'CONFLITO', [
          { campo: 'cpf', mensagem: 'Voluntário já possui cadastro.' },
        ]);
      }
    }

    await voluntario.update({
      nomeCompleto: dados.nomeCompleto.trim(),
      cpf: cpfLimpo,
      email: dados.email.trim().toLowerCase(),
      telefone: dados.telefone.trim(),
      disponibilidade: dados.disponibilidade.trim(),
      areaAtuacao: dados.areaAtuacao.trim(),
    });

    return formatarVoluntario(voluntario, { mascarar: false });
  }

  async alterarStatus(id, status) {
    const voluntario = await voluntarioRepository.buscarPorId(id);
    if (!voluntario) {
      throw AppError.naoEncontrado('Voluntário não encontrado.');
    }

    const statusNormalizado = typeof status === 'string' ? status.trim().toUpperCase() : status;
    const { valido, erros } = validarStatusVoluntario(statusNormalizado);
    if (!valido) {
      throw new AppError('Dados inválidos.', 400, 'VALIDACAO', erros);
    }

    if (statusNormalizado === 'ATIVO') {
      await voluntario.ativar();
    } else {
      await voluntario.inativar();
    }

    return formatarVoluntario(voluntario, { mascarar: false });
  }
}

module.exports = new VoluntarioService();