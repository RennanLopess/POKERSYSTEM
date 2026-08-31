import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/prisma/prisma.service';
import type { RequestMetadata } from '../../common/types/auth-context';

export interface AuditInput {
  clubId: string;
  userId?: string | null;
  /** Verbo no formato `modulo.acao`, ex.: `auth.login`, `torneio.premiacao.editar`. */
  action: string;
  entity?: string | null;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown> | null;
  request?: Partial<RequestMetadata> | null;
}

/** Acoes de autenticacao, centralizadas para evitar erro de digitacao. */
export const AuditAction = {
  LOGIN_SUCCESS: 'auth.login.sucesso',
  LOGIN_FAILED: 'auth.login.falha',
  LOGIN_LOCKED: 'auth.login.bloqueado',
  LOGOUT: 'auth.logout',
  LOGOUT_ALL: 'auth.logout.todas_sessoes',
  TOKEN_REFRESH: 'auth.token.renovado',
  TOKEN_REUSE_DETECTED: 'auth.token.reuso_detectado',
  TWO_FACTOR_SETUP_STARTED: 'auth.2fa.setup_iniciado',
  TWO_FACTOR_ENABLED: 'auth.2fa.ativado',
  TWO_FACTOR_DISABLED: 'auth.2fa.desativado',
  TWO_FACTOR_FAILED: 'auth.2fa.codigo_invalido',
  TWO_FACTOR_RECOVERY_USED: 'auth.2fa.codigo_recuperacao_usado',
  PASSWORD_CHANGED: 'auth.senha.alterada',
} as const;

/**
 * Escrita do log de auditoria.
 *
 * Regra deliberada: falha ao gravar auditoria NUNCA derruba a operacao de
 * negocio — o erro e registrado no log da aplicacao e a requisicao segue. O
 * contrario significaria, por exemplo, impedir um jogador de se inscrever
 * porque a tabela de auditoria esta indisponivel.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          clubId: input.clubId,
          userId: input.userId ?? null,
          action: input.action,
          entity: input.entity ?? null,
          entityId: input.entityId ?? null,
          before: this.toJson(input.before),
          after: this.toJson(input.after),
          metadata: this.toJson(input.metadata),
          ipAddress: input.request?.ipAddress ?? null,
          userAgent: input.request?.userAgent ?? null,
          requestId: input.request?.requestId ?? null,
        },
      });
    } catch (error) {
      this.logger.error(
        `Nao foi possivel registrar a auditoria "${input.action}": ${(error as Error).message}`,
      );
    }
  }

  /**
   * Remove campos sensiveis antes de persistir o snapshot.
   * Nunca gravamos senha, segredo TOTP ou token no log.
   */
  private toJson(value: unknown): Prisma.InputJsonValue | undefined {
    if (value === undefined || value === null) return undefined;

    const redacted = JSON.parse(
      JSON.stringify(value, (key, val) => {
        const lower = key.toLowerCase();
        if (
          lower.includes('password') ||
          lower.includes('senha') ||
          lower.includes('secret') ||
          lower.includes('token') ||
          lower.includes('hash') ||
          lower.includes('recoverycode')
        ) {
          return '[REDACTED]';
        }
        return val;
      }),
    );

    return redacted as Prisma.InputJsonValue;
  }
}
