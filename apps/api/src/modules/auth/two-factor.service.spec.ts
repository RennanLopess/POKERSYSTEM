import { randomBytes } from 'node:crypto';
import { authenticator } from 'otplib';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AppConfigService } from '../../config/app-config.service';
import { FieldCryptoService } from '../../infra/crypto/field-crypto.service';
import { TwoFactorService } from './two-factor.service';

function buildServices() {
  const config = {
    encryption: { fieldKey: randomBytes(32), blindIndexKey: randomBytes(32) },
    totp: { issuer: 'StackHouse', window: 1 },
  } as unknown as AppConfigService;

  const crypto = new FieldCryptoService(config);
  return { crypto, twoFactor: new TwoFactorService(config, crypto) };
}

describe('TwoFactorService', () => {
  let twoFactor: TwoFactorService;

  beforeEach(() => {
    ({ twoFactor } = buildServices());
  });

  describe('segredo e QR Code', () => {
    it('gera segredos distintos a cada chamada', () => {
      expect(twoFactor.generateSecret()).not.toBe(twoFactor.generateSecret());
    });

    it('monta a URI otpauth com emissor e conta', () => {
      const url = twoFactor.buildOtpauthUrl(twoFactor.generateSecret(), 'admin@stackhouse.local');
      expect(url).toMatch(/^otpauth:\/\/totp\//);
      expect(url).toContain('StackHouse');
      expect(url).toContain('admin%40stackhouse.local');
    });

    it('gera o QR Code como data URL de imagem', async () => {
      const url = twoFactor.buildOtpauthUrl(twoFactor.generateSecret(), 'admin@stackhouse.local');
      await expect(twoFactor.buildQrCodeDataUrl(url)).resolves.toMatch(/^data:image\/png;base64,/);
    });
  });

  describe('verifyCode', () => {
    it('aceita o codigo corrente gerado a partir do segredo', () => {
      const secret = twoFactor.generateSecret();
      const encrypted = twoFactor.encryptSecret(secret);

      expect(twoFactor.verifyCode(encrypted, authenticator.generate(secret))).toBe(true);
    });

    it('aceita o codigo com espacos e pontuacao digitados pelo usuario', () => {
      const secret = twoFactor.generateSecret();
      const encrypted = twoFactor.encryptSecret(secret);
      const code = authenticator.generate(secret);

      expect(twoFactor.verifyCode(encrypted, `${code.slice(0, 3)} ${code.slice(3)}`)).toBe(true);
    });

    it('rejeita codigo errado', () => {
      const secret = twoFactor.generateSecret();
      const encrypted = twoFactor.encryptSecret(secret);
      const wrong = authenticator.generate(secret) === '000000' ? '111111' : '000000';

      expect(twoFactor.verifyCode(encrypted, wrong)).toBe(false);
    });

    it('rejeita codigo com tamanho invalido', () => {
      const encrypted = twoFactor.encryptSecret(twoFactor.generateSecret());
      expect(twoFactor.verifyCode(encrypted, '123')).toBe(false);
      expect(twoFactor.verifyCode(encrypted, '12345678')).toBe(false);
    });

    it('rejeita quando o segredo nao pode ser decifrado', () => {
      const outra = buildServices().twoFactor;
      const secret = twoFactor.generateSecret();
      const encrypted = twoFactor.encryptSecret(secret);

      expect(outra.verifyCode(encrypted, authenticator.generate(secret))).toBe(false);
    });
  });

  describe('codigos de recuperacao', () => {
    it('gera 10 codigos no formato XXXX-XXXX, sem caracteres ambiguos', () => {
      const { plain, hashed } = twoFactor.generateRecoveryCodes();

      expect(plain).toHaveLength(10);
      expect(hashed).toHaveLength(10);
      for (const code of plain) {
        expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
      }
    });

    it('nao repete codigos', () => {
      const { plain } = twoFactor.generateRecoveryCodes();
      expect(new Set(plain).size).toBe(plain.length);
    });

    it('consome o codigo usado e devolve os demais', () => {
      const { plain, hashed } = twoFactor.generateRecoveryCodes();

      const remaining = twoFactor.consumeRecoveryCode(hashed, plain[3]);
      expect(remaining).not.toBeNull();
      expect(remaining).toHaveLength(9);
      // O mesmo codigo nao serve duas vezes.
      expect(twoFactor.consumeRecoveryCode(remaining!, plain[3])).toBeNull();
    });

    it('aceita o codigo digitado em minusculas e com espacos', () => {
      const { plain, hashed } = twoFactor.generateRecoveryCodes();
      expect(twoFactor.consumeRecoveryCode(hashed, `  ${plain[0].toLowerCase()} `)).toHaveLength(9);
    });

    it('rejeita codigo inexistente', () => {
      const { hashed } = twoFactor.generateRecoveryCodes();
      expect(twoFactor.consumeRecoveryCode(hashed, 'ZZZZ-ZZZZ')).toBeNull();
    });

    it('rejeita quando nao ha codigos cadastrados', () => {
      expect(twoFactor.consumeRecoveryCode([], 'ABCD-2345')).toBeNull();
    });
  });
});
