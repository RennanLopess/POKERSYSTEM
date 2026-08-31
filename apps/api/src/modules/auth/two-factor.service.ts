import { Injectable } from '@nestjs/common';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { randomBytes } from 'node:crypto';
import { AppConfigService } from '../../config/app-config.service';
import { FieldCryptoService } from '../../infra/crypto/field-crypto.service';

export interface RecoveryCodeSet {
  /** Codigos em texto claro — exibidos ao usuario uma unica vez. */
  plain: string[];
  /** Hashes persistidos no banco. */
  hashed: string[];
}

const RECOVERY_CODE_COUNT = 10;

/**
 * Autenticacao em dois fatores por TOTP (compativel com Google Authenticator,
 * Authy, 1Password, Microsoft Authenticator e afins).
 *
 * O segredo e cifrado antes de tocar o banco. Os codigos de recuperacao sao
 * guardados apenas como hash e consumidos no uso (uso unico).
 */
@Injectable()
export class TwoFactorService {
  constructor(
    private readonly config: AppConfigService,
    private readonly crypto: FieldCryptoService,
  ) {
    authenticator.options = {
      window: this.config.totp.window,
      step: 30,
      digits: 6,
    };
  }

  generateSecret(): string {
    return authenticator.generateSecret();
  }

  buildOtpauthUrl(secret: string, accountLabel: string): string {
    return authenticator.keyuri(accountLabel, this.config.totp.issuer, secret);
  }

  async buildQrCodeDataUrl(otpauthUrl: string): Promise<string> {
    return QRCode.toDataURL(otpauthUrl, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 260,
      color: { dark: '#0B1512', light: '#FFFFFF' },
    });
  }

  /** Verifica um codigo TOTP contra o segredo (ainda cifrado) do usuario. */
  verifyCode(encryptedSecret: string, code: string): boolean {
    const secret = this.crypto.tryDecrypt(encryptedSecret);
    if (!secret) return false;

    const normalized = code.replace(/\D/g, '');
    if (normalized.length !== 6) return false;

    try {
      return authenticator.verify({ token: normalized, secret });
    } catch {
      return false;
    }
  }

  encryptSecret(secret: string): string {
    return this.crypto.encrypt(secret);
  }

  /**
   * Gera codigos de recuperacao no formato `XXXX-XXXX` (base32 sem caracteres
   * ambiguos), evitando confusao entre 0/O e 1/I na hora de digitar.
   */
  generateRecoveryCodes(): RecoveryCodeSet {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const plain: string[] = [];

    for (let i = 0; i < RECOVERY_CODE_COUNT; i += 1) {
      const bytes = randomBytes(8);
      const chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]);
      plain.push(`${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}`);
    }

    return { plain, hashed: plain.map((code) => this.crypto.hashToken(code)) };
  }

  /**
   * Procura o codigo de recuperacao informado na lista de hashes.
   * Devolve a lista restante (sem o codigo consumido) ou `null` se nao conferir.
   */
  consumeRecoveryCode(hashedCodes: string[], code: string): string[] | null {
    const normalized = code.trim().toUpperCase();
    const candidate = this.crypto.hashToken(normalized);

    const index = hashedCodes.findIndex((stored) => this.crypto.safeCompare(stored, candidate));
    if (index === -1) return null;

    return hashedCodes.filter((_, i) => i !== index);
  }
}
