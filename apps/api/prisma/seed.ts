/**
 * Seed de fundacao do StackHouse.
 *
 * Cria o minimo necessario para o sistema ser usavel: o clube, o catalogo de
 * permissoes, os grupos de acesso pre-configurados e a conta administrativa.
 *
 * E idempotente: rodar varias vezes nao duplica nada. O catalogo de permissoes
 * e sincronizado a partir de `@stackhouse/shared-types` — permissoes novas sao
 * criadas, as existentes tem os textos atualizados e as que sairam do catalogo
 * sao removidas (junto com os vinculos, por cascata).
 *
 * Uso: pnpm db:seed
 */
import { Algorithm, hash } from '@node-rs/argon2';
import { PrismaClient, StaffRole } from '@prisma/client';
import {
  DEFAULT_PERMISSION_GROUPS,
  PERMISSIONS,
  PERMISSION_CODES,
  validatePasswordStrength,
} from '@stackhouse/shared-types';

const prisma = new PrismaClient();

function env(key: string, fallback: string): string {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value.trim() : fallback;
}

async function main(): Promise<void> {
  console.info('▸ Iniciando seed do StackHouse\n');

  const club = await seedClub();
  await syncPermissions();
  const groupsBySlug = await seedPermissionGroups(club.id);
  await seedAdminUser(club.id, groupsBySlug);

  console.info('\n✔ Seed concluido.');
}

// ── Clube ────────────────────────────────────────────────────────────────────

async function seedClub() {
  const name = env('SEED_CLUB_NAME', 'StackHouse Poker Club');

  const existing = await prisma.club.findFirst({ orderBy: { createdAt: 'asc' } });

  if (existing) {
    console.info(`  clube        · ja existe: ${existing.name}`);
    return existing;
  }

  const club = await prisma.club.create({
    data: {
      name,
      currency: 'BRL',
      timezone: 'America/Sao_Paulo',
      locale: 'pt-BR',
      requiredPlayerFields: ['fullName', 'cpf', 'phone'],
      settings: {
        maxPlayersPerTable: 9,
        defaultItmPercent: 15,
        publicScheduleEnabled: true,
      },
    },
  });

  console.info(`  clube        · criado: ${club.name}`);
  return club;
}

// ── Permissoes ───────────────────────────────────────────────────────────────

async function syncPermissions(): Promise<void> {
  for (const permission of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: permission.code },
      create: {
        code: permission.code,
        module: permission.module,
        action: permission.action,
        label: permission.label,
        description: permission.description,
        sensitive: permission.sensitive ?? false,
      },
      update: {
        module: permission.module,
        action: permission.action,
        label: permission.label,
        description: permission.description,
        sensitive: permission.sensitive ?? false,
      },
    });
  }

  const removed = await prisma.permission.deleteMany({
    where: { code: { notIn: [...PERMISSION_CODES] } },
  });

  console.info(
    `  permissoes   · ${PERMISSIONS.length} sincronizadas` +
      (removed.count > 0 ? `, ${removed.count} obsoleta(s) removida(s)` : ''),
  );
}

// ── Grupos de permissao ──────────────────────────────────────────────────────

async function seedPermissionGroups(clubId: string): Promise<Map<string, string>> {
  const allPermissions = await prisma.permission.findMany({ select: { id: true, code: true } });
  const idByCode = new Map(allPermissions.map((p) => [p.code, p.id]));

  const result = new Map<string, string>();

  for (const definition of DEFAULT_PERMISSION_GROUPS) {
    const group = await prisma.permissionGroup.upsert({
      where: { clubId_slug: { clubId, slug: definition.slug } },
      create: {
        clubId,
        slug: definition.slug,
        name: definition.name,
        description: definition.description,
        isSystem: true,
        requiresTwoFactor: definition.requiresTwoFactor,
        defaultStaffRole: definition.staffRole as StaffRole,
      },
      update: {
        name: definition.name,
        description: definition.description,
        isSystem: true,
        requiresTwoFactor: definition.requiresTwoFactor,
        defaultStaffRole: definition.staffRole as StaffRole,
      },
    });

    const codes =
      definition.permissions === '*' ? [...PERMISSION_CODES] : [...new Set(definition.permissions)];

    const permissionIds = codes
      .map((code) => idByCode.get(code))
      .filter((id): id is string => Boolean(id));

    // Reaplica o conjunto inteiro: garante que uma permissao retirada do
    // catalogo do grupo tambem saia do banco.
    await prisma.$transaction([
      prisma.permissionGroupPermission.deleteMany({ where: { groupId: group.id } }),
      prisma.permissionGroupPermission.createMany({
        data: permissionIds.map((permissionId) => ({ groupId: group.id, permissionId })),
        skipDuplicates: true,
      }),
    ]);

    result.set(definition.slug, group.id);
    console.info(
      `  grupo        · ${definition.name.padEnd(20)} ${permissionIds.length} permissao(oes)`,
    );
  }

  return result;
}

// ── Usuario administrador ────────────────────────────────────────────────────

async function seedAdminUser(clubId: string, groupsBySlug: Map<string, string>): Promise<void> {
  const email = env('SEED_ADMIN_EMAIL', 'admin@stackhouse.local').toLowerCase();
  const username = env('SEED_ADMIN_USERNAME', 'admin').toLowerCase();
  const name = env('SEED_ADMIN_NAME', 'Administrador do Clube');
  const password = env('SEED_ADMIN_PASSWORD', 'StackHouse@2026');

  const problems = validatePasswordStrength(password);
  if (problems.length > 0) {
    throw new Error(
      `SEED_ADMIN_PASSWORD nao atende a politica de senha:\n${problems.map((p) => `  • ${p}`).join('\n')}`,
    );
  }

  const existing = await prisma.user.findFirst({ where: { clubId, email } });

  if (existing) {
    console.info(`  admin        · ja existe: ${existing.email} (senha preservada)`);
    return;
  }

  const passwordHash = await hash(password, {
    algorithm: Algorithm.Argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const user = await prisma.user.create({
    data: {
      clubId,
      name,
      email,
      username,
      passwordHash,
      staffRole: StaffRole.ADMIN,
      isSuperAdmin: true,
      // Forca a troca no primeiro acesso: a senha do seed e publica no .env.example.
      mustChangePassword: true,
      groups: {
        create: groupsBySlug.has('administrador')
          ? [{ groupId: groupsBySlug.get('administrador')! }]
          : [],
      },
    },
  });

  console.info(`  admin        · criado: ${user.email}`);
  console.info('\n  ┌─────────────────────────────────────────────────────────┐');
  console.info('  │ ACESSO INICIAL                                          │');
  console.info(`  │ usuario : ${username.padEnd(44)}│`);
  console.info(`  │ senha   : ${password.padEnd(44)}│`);
  console.info('  │                                                         │');
  console.info('  │ O sistema pedira a troca da senha e o cadastro do 2FA   │');
  console.info('  │ no primeiro login.                                      │');
  console.info('  └─────────────────────────────────────────────────────────┘');
}

main()
  .catch((error) => {
    console.error('\n✖ Falha no seed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
