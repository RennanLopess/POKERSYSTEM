import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type Env } from './env.schema';

/**
 * Acesso tipado a configuracao. Nenhum outro ponto do codigo deve ler
 * `process.env` diretamente.
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  private get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true }) as Env[K];
  }

  get nodeEnv(): Env['NODE_ENV'] {
    return this.get('NODE_ENV');
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get isTest(): boolean {
    return this.nodeEnv === 'test';
  }

  get databaseUrl(): string {
    return this.get('DATABASE_URL');
  }

  get redisUrl(): string {
    return this.get('REDIS_URL');
  }

  get port(): number {
    return this.get('API_PORT');
  }

  get globalPrefix(): string {
    return this.get('API_GLOBAL_PREFIX');
  }

  get corsOrigins(): string[] {
    return this.get('CORS_ORIGINS');
  }

  get swaggerEnabled(): boolean {
    return this.get('SWAGGER_ENABLED');
  }

  get jwt() {
    return {
      accessSecret: this.get('JWT_ACCESS_SECRET'),
      accessTtl: this.get('JWT_ACCESS_TTL'),
      refreshSecret: this.get('JWT_REFRESH_SECRET'),
      refreshTtl: this.get('JWT_REFRESH_TTL'),
      challengeSecret: this.get('JWT_CHALLENGE_SECRET'),
      challengeTtl: this.get('JWT_CHALLENGE_TTL'),
    };
  }

  get encryption() {
    return {
      fieldKey: Buffer.from(this.get('FIELD_ENCRYPTION_KEY'), 'base64'),
      blindIndexKey: Buffer.from(this.get('BLIND_INDEX_KEY'), 'base64'),
    };
  }

  get totp() {
    return {
      issuer: this.get('TOTP_ISSUER'),
      window: this.get('TOTP_WINDOW'),
    };
  }

  get loginPolicy() {
    return {
      maxAttempts: this.get('LOGIN_MAX_ATTEMPTS'),
      lockMinutes: this.get('LOGIN_LOCK_MINUTES'),
    };
  }

  get throttle() {
    return {
      ttlSeconds: this.get('THROTTLE_TTL'),
      limit: this.get('THROTTLE_LIMIT'),
    };
  }

  get payments() {
    return {
      provider: this.get('PAYMENT_PROVIDER'),
      mockAutoConfirmMs: this.get('PAYMENT_MOCK_AUTO_CONFIRM_MS'),
      intentTtlMinutes: this.get('PAYMENT_INTENT_TTL_MINUTES'),
    };
  }
}
