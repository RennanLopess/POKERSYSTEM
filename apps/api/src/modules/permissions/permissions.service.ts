import { Injectable, Logger } from '@nestjs/common';
import { PermissionEffect, type UserStatus } from '@prisma/client';
import { resolveEffectivePermissions, type StaffRole } from '@stackhouse/shared-types';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { RedisService } from '../../infra/redis/redis.service';

/** Retrato do usuario usado a cada requisicao autenticada. */
export interface UserSnapshot {
  userId: string;
  clubId: string;
  username: string;
  staffRole: StaffRole;
  status: UserStatus;
  isSuperAdmin: boolean;
  twoFactorEnabled: boolean;
  mustChangePassword: boolean;
  permissionsVersion: number;
  permissions: string[];
  groups: Array<{ id: string; name: string; slug: string }>;
  /** Algum dos grupos do usuario obriga o uso de 2FA. */
  requiresTwoFactor: boolean;
}

const SNAPSHOT_TTL_SECONDS = 300;
const snapshotKey = (userId: string) => `stackhouse:user-snapshot:${userId}`;

/**
 * Resolucao e cache das permissoes efetivas.
 *
 * O calculo envolve tres tabelas e roda em toda requisicao autenticada, entao o
 * resultado fica no Redis. A invalidacao e explicita (`invalidate`) sempre que
 * grupos, overrides ou status do usuario mudam; o TTL de 5 minutos existe apenas
 * como rede de seguranca caso alguma invalidacao seja esquecida.
 *
 * Alem do cache, cada usuario tem um `permissionsVersion` no banco. Ele e gravado
 * dentro do access token; quando as permissoes mudam, a versao e incrementada e
 * os tokens ja emitidos deixam de valer imediatamente — sem esperar expirar.
 */
@Injectable()
export class PermissionsService {
  private readonly logger = new Logger(PermissionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async getSnapshot(userId: string): Promise<UserSnapshot | null> {
    const cached = await this.redis.getJson<UserSnapshot>(snapshotKey(userId));
    if (cached) return cached;

    const snapshot = await this.buildSnapshot(userId);
    if (snapshot) {
      await this.redis.setJson(snapshotKey(userId), snapshot, SNAPSHOT_TTL_SECONDS);
    }
    return snapshot;
  }

  /** Le direto do banco, ignorando o cache. */
  async buildSnapshot(userId: string): Promise<UserSnapshot | null> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        groups: {
          include: {
            group: {
              include: { permissions: { include: { permission: { select: { code: true } } } } },
            },
          },
        },
        overrides: { include: { permission: { select: { code: true } } } },
      },
    });

    if (!user) return null;

    const groupPermissions = user.groups.map((membership) =>
      membership.group.permissions.map((link) => link.permission.code),
    );

    const allowOverrides = user.overrides
      .filter((o) => o.effect === PermissionEffect.ALLOW)
      .map((o) => o.permission.code);

    const denyOverrides = user.overrides
      .filter((o) => o.effect === PermissionEffect.DENY)
      .map((o) => o.permission.code);

    const permissions = resolveEffectivePermissions({
      isSuperAdmin: user.isSuperAdmin,
      groupPermissions,
      allowOverrides,
      denyOverrides,
    });

    return {
      userId: user.id,
      clubId: user.clubId,
      username: user.username,
      staffRole: user.staffRole as StaffRole,
      status: user.status,
      isSuperAdmin: user.isSuperAdmin,
      twoFactorEnabled: user.twoFactorEnabled,
      mustChangePassword: user.mustChangePassword,
      permissionsVersion: user.permissionsVersion,
      permissions: [...permissions].sort(),
      groups: user.groups.map((m) => ({
        id: m.group.id,
        name: m.group.name,
        slug: m.group.slug,
      })),
      requiresTwoFactor: user.isSuperAdmin || user.groups.some((m) => m.group.requiresTwoFactor),
    };
  }

  /** Descarta o cache de um usuario. Chamar apos qualquer mudanca de acesso. */
  async invalidate(userId: string): Promise<void> {
    await this.redis.del(snapshotKey(userId));
  }

  async invalidateMany(userIds: string[]): Promise<void> {
    await this.redis.del(...userIds.map(snapshotKey));
  }

  /**
   * Incrementa a versao de permissoes do usuario e limpa o cache.
   * Efeito pratico: todos os access tokens dele param de valer agora.
   */
  async revokeAccess(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { permissionsVersion: { increment: 1 } },
    });
    await this.invalidate(userId);
    this.logger.log(`Permissoes do usuario ${userId} revalidadas (tokens antigos invalidados)`);
  }

  /** Invalida o acesso de todos os membros de um grupo (usado ao editar o grupo). */
  async revokeAccessForGroup(groupId: string): Promise<void> {
    const members = await this.prisma.userPermissionGroup.findMany({
      where: { groupId },
      select: { userId: true },
    });
    if (members.length === 0) return;

    const userIds = members.map((m) => m.userId);
    await this.prisma.user.updateMany({
      where: { id: { in: userIds } },
      data: { permissionsVersion: { increment: 1 } },
    });
    await this.invalidateMany(userIds);
  }
}
