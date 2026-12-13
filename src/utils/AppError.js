// Erro de negócio esperado, com código HTTP e mensagem segura para o cliente.
class AppError extends Error {
  constructor(mensagem, statusCode = 400, codigo = 'ERRO', campos = undefined) {
    super(mensagem);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.campos = campos;
  }

  static validacao(campos, mensagem = 'Dados inválidos.') {
    return new AppError(mensagem, 400, 'VALIDACAO', campos);
  }

  static naoAutenticado(mensagem = 'Não autenticado.') {
    return new AppError(mensagem, 401, 'NAO_AUTENTICADO');
  }

  static naoEncontrado(mensagem = 'Recurso não encontrado.') {
    return new AppError(mensagem, 404, 'NAO_ENCONTRADO');
  }

  static conflito(mensagem, campos) {
    return new AppError(mensagem, 409, 'CONFLITO', campos);
  }

  static regraNegocio(mensagem) {
    return new AppError(mensagem, 422, 'REGRA_NEGOCIO');
  }
}

module.exports = AppError;
