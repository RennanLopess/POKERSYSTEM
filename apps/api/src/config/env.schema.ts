import { z } from 'zod';

/**
 * Validacao do ambiente. A aplicacao NAO sobe com configuracao invalida —
 * e melhor falhar no boot do que descobrir uma chave ausente em producao.
 */

const base64Key32 = (label: string) =>
  z
    .string()
    .min(1, `${label} e obrigatoria`)
    .refine((value) => {
      if (value.includes('<GERAR>')) return false;
      try {
        return Buffer.from(value, 'base64').length === 32;
      } catch {
        return false;
      }
    }, `${label} deve ser 32 bytes em base64. Gere com: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`);

const secret = (label: string) =>
  z
    .string()
    .min(32, `${label} deve ter no minimo 32 caracteres`)
    .refine((v) => !v.includes('<GERAR>'), `${label} ainda esta com o valor de exemplo`);

const booleanish = z
  .enum(['true', 'false', '1', '0'])
  .default('false')
  .transform((v) => v === 'true' || v === '1');

const port = z.coerce.number().int().min(1).max(65535);

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TZ: z.string().default('UTC'),

  DATABASE_URL: z.string().url('DATABASE_URL deve ser uma URL postgres valida'),
  REDIS_URL: z.string().url('REDIS_URL deve ser uma URL redis valida'),

  API_PORT: port.default(3333),
  API_GLOBAL_PREFIX: z.string().default('api/v1'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  SWAGGER_ENABLED: booleanish,

  JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_SECRET: secret('JWT_REFRESH_SECRET'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  JWT_CHALLENGE_SECRET: secret('JWT_CHALLENGE_SECRET'),
  JWT_CHALLENGE_TTL: z.string().default('5m'),

  FIELD_ENCRYPTION_KEY: base64Key32('FIELD_ENCRYPTION_KEY'),
  BLIND_INDEX_KEY: base64Key32('BLIND_INDEX_KEY'),

  TOTP_ISSUER: z.string().default('StackHouse'),
  TOTP_WINDOW: z.coerce.number().int().min(0).max(5).default(1),

  LOGIN_MAX_ATTEMPTS: z.coerce.number().int().min(1).default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().min(1).default(15),
  THROTTLE_TTL: z.coerce.number().int().min(1).default(60),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(120),

  PAYMENT_PROVIDER: z.enum(['mock']).default('mock'),
  PAYMENT_MOCK_AUTO_CONFIRM_MS: z.coerce.number().int().min(0).default(5000),
  PAYMENT_INTENT_TTL_MINUTES: z.coerce.number().int().min(1).default(30),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Valida o ambiente e devolve o objeto tipado.
 * Em caso de erro, lanca com a lista completa de problemas de uma vez.
 */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  • ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Configuracao de ambiente invalida.\n${problems}\n\n` +
        'Confira o arquivo .env na raiz do projeto (use .env.example como referencia).',
    );
  }

  return result.data;
}
