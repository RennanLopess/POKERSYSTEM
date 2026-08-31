import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApiErrorCode, type ApiErrorBody } from '@stackhouse/shared-types';
import type { Request, Response } from 'express';

/**
 * Filtro global de excecoes.
 *
 * Garante que TODA resposta de erro tenha o mesmo formato (`ApiErrorBody`), com
 * mensagem em portugues e um `code` estavel. Erros inesperados sao registrados
 * com stack completo no log, mas o cliente recebe apenas uma mensagem generica —
 * detalhe interno nunca vaza.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpException');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request & { requestId?: string }>();

    const { status, body } = this.describe(exception);

    const payload: ApiErrorBody = {
      ...body,
      statusCode: status,
      path: request.url,
      timestamp: new Date().toISOString(),
      requestId: request.requestId,
    };

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status} [${payload.requestId ?? '-'}]`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else {
      this.logger.warn(`${request.method} ${request.url} -> ${status} ${payload.code}`);
    }

    response.status(status).json(payload);
  }

  private describe(exception: unknown): {
    status: number;
    body: Omit<ApiErrorBody, 'statusCode' | 'path' | 'timestamp' | 'requestId'>;
  } {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.fromPrismaError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        body: {
          code: ApiErrorCode.VALIDATION_FAILED,
          message: 'Dados invalidos para a operacao solicitada.',
        },
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: {
        code: ApiErrorCode.INTERNAL_ERROR,
        message: 'Ocorreu um erro inesperado. Tente novamente em instantes.',
      },
    };
  }

  private fromHttpException(exception: HttpException) {
    const status = exception.getStatus();
    const response = exception.getResponse();

    if (typeof response === 'string') {
      return { status, body: { code: this.defaultCodeFor(status), message: response } };
    }

    const record = response as Record<string, unknown>;

    // Erros do ValidationPipe chegam com `message` como array de strings.
    const rawMessage = record.message;
    const message = Array.isArray(rawMessage)
      ? 'Alguns campos precisam ser corrigidos.'
      : ((rawMessage as string) ?? exception.message);

    const details =
      (record.details as Record<string, string[]> | undefined) ??
      (Array.isArray(rawMessage) ? { _: rawMessage as string[] } : undefined);

    const {
      code: _code,
      message: _message,
      details: _details,
      statusCode: _s,
      error: _e,
      ...extra
    } = record;

    return {
      status,
      body: {
        code: (record.code as string) ?? this.defaultCodeFor(status),
        message,
        details,
        ...extra,
      },
    };
  }

  private fromPrismaError(exception: Prisma.PrismaClientKnownRequestError) {
    const target = (exception.meta?.target as string[] | undefined)?.join(', ');

    switch (exception.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          body: {
            code: ApiErrorCode.CONFLICT,
            message: target
              ? `Ja existe um registro com este valor (${target}).`
              : 'Ja existe um registro com estes dados.',
          },
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          body: { code: ApiErrorCode.NOT_FOUND, message: 'Registro nao encontrado.' },
        };
      case 'P2003':
        return {
          status: HttpStatus.CONFLICT,
          body: {
            code: ApiErrorCode.CONFLICT,
            message: 'Existe outro registro vinculado que impede esta operacao.',
          },
        };
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          body: {
            code: ApiErrorCode.INTERNAL_ERROR,
            message: 'Erro ao acessar o banco de dados.',
          },
        };
    }
  }

  private defaultCodeFor(status: number): string {
    switch (status) {
      case HttpStatus.UNAUTHORIZED:
        return ApiErrorCode.UNAUTHORIZED;
      case HttpStatus.FORBIDDEN:
        return ApiErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ApiErrorCode.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ApiErrorCode.CONFLICT;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ApiErrorCode.RATE_LIMITED;
      case HttpStatus.BAD_REQUEST:
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return ApiErrorCode.VALIDATION_FAILED;
      default:
        return ApiErrorCode.INTERNAL_ERROR;
    }
  }
}
