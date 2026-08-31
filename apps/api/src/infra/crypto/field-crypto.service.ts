import { Injectable } from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { AppConfigService } from '../../config/app-config.service';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits, tamanho recomendado para GCM
const AUTH_TAG_LENGTH = 16;
const VERSION = 'v1';

/**
 * Criptografia de campos sensiveis em repouso (LGPD).
 *
 * Formato armazenado: `v1:<iv-base64>:<authTag-base64>:<ciphertext-base64>`.
 * O prefixo de versao permite rotacionar algoritmo/chave no futuro sem
 * ambiguidade sobre como decifrar registros antigos.
 *
 * Para campos que precisam ser pesquisados (CPF), guardamos tambem um
 * "indice cego": um HMAC deterministico do valor normalizado. Ele permite
 * busca exata e restricao de unicidade sem jamais decifrar a base.
 */
@Injectable()
export class FieldCryptoService {
  private readonly key: Buffer;
  private readonly blindIndexKey: Buffer;

  constructor(config: AppConfigService) {
    this.key = config.encryption.fieldKey;
    this.blindIndexKey = config.encryption.blindIndexKey;
  }

  encrypt(plaintext: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv, { authTagLength: AUTH_TAG_LENGTH });

    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return [
      VERSION,
      iv.toString('base64'),
      authTag.toString('base64'),
      ciphertext.toString('base64'),
    ].join(':');
  }

  decrypt(payload: string): string {
    const parts = payload.split(':');
    if (parts.length !== 4 || parts[0] !== VERSION) {
      throw new Error('Conteudo cifrado em formato desconhecido.');
    }

    const [, ivB64, authTagB64, ciphertextB64] = parts;
    const decipher = createDecipheriv(ALGORITHM, this.key, Buffer.from(ivB64, 'base64'), {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(Buffer.from(authTagB64, 'base64'));

    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextB64, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  }

  /** Decifra sem lancar: util ao listar registros possivelmente legados. */
  tryDecrypt(payload: string | null | undefined): string | null {
    if (!payload) return null;
    try {
      return this.decrypt(payload);
    } catch {
      return null;
    }
  }

  /**
   * Indice cego deterministico. `normalize` remove tudo que nao for digito,
   * garantindo que "123.456.789-00" e "12345678900" gerem o mesmo indice.
   */
  blindIndex(value: string, normalize: 'digits' | 'lowercase' | 'none' = 'digits'): string {
    const normalized =
      normalize === 'digits'
        ? value.replace(/\D/g, '')
        : normalize === 'lowercase'
          ? value.trim().toLowerCase()
          : value;

    return createHmac('sha256', this.blindIndexKey).update(normalized).digest('hex');
  }

  /** Comparacao de strings em tempo constante (tokens, codigos de recuperacao). */
  safeCompare(a: string, b: string): boolean {
    const bufferA = Buffer.from(a);
    const bufferB = Buffer.from(b);
    if (bufferA.length !== bufferB.length) return false;
    return timingSafeEqual(bufferA, bufferB);
  }

  /** Hash SHA-256 (usado para guardar refresh tokens sem o valor original). */
  hashToken(token: string): string {
    return createHmac('sha256', this.blindIndexKey).update(token).digest('hex');
  }

  randomToken(bytes = 48): string {
    return randomBytes(bytes).toString('base64url');
  }
}
