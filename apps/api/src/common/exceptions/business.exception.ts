import { HttpException, HttpStatus } from '@nestjs/common';
import { ApiErrorCode } from '@stackhouse/shared-types';

/**
 * Erro de regra de negocio.
 *
 * Diferente de um `HttpException` cru, sempre carrega um `code` estavel que o
 * frontend usa para decidir o fluxo (ex.: `TWO_FACTOR_REQUIRED` abre a tela de
 * codigo em vez de mostrar "erro"). A mensagem ja vem pronta para o usuario.
 */
export class BusinessException extends HttpException {
  constructor(
    readonly code: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    readonly details?: Record<string, string[]>,
    /** Dados extras devolvidos junto do erro (ex.: `challengeToken`). */
    readonly payload?: Record<string, unknown>,
  ) {
    super({ code, message, details, ...payload }, status);
  }

  static notFound(entity: string, id?: string): BusinessException {
    return new BusinessException(
      ApiErrorCode.NOT_FOUND,
      id ? `${entity} nao encontrado (${id}).` : `${entity} nao encontrado.`,
      HttpStatus.NOT_FOUND,
    );
  }

  static conflict(message: string, details?: Record<string, string[]>): BusinessException {
    return new BusinessException(ApiErrorCode.CONFLICT, message, HttpStatus.CONFLICT, details);
  }

  static forbidden(message = 'Voce nao tem permissao para executar esta acao.'): BusinessException {
    return new BusinessException(ApiErrorCode.FORBIDDEN, message, HttpStatus.FORBIDDEN);
  }

  static unauthorized(
    code: string = ApiErrorCode.UNAUTHORIZED,
    message = 'Sessao invalida ou expirada. Faca login novamente.',
    payload?: Record<string, unknown>,
  ): BusinessException {
    return new BusinessException(code, message, HttpStatus.UNAUTHORIZED, undefined, payload);
  }

  static validation(message: string, details?: Record<string, string[]>): BusinessException {
    return new BusinessException(
      ApiErrorCode.VALIDATION_FAILED,
      message,
      HttpStatus.UNPROCESSABLE_ENTITY,
      details,
    );
  }
}
