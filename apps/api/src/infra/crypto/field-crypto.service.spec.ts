import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { AppConfigService } from '../../config/app-config.service';
import { FieldCryptoService } from './field-crypto.service';

function buildService(): FieldCryptoService {
  const config = {
    encryption: {
      fieldKey: randomBytes(32),
      blindIndexKey: randomBytes(32),
    },
  } as unknown as AppConfigService;

  return new FieldCryptoService(config);
}

describe('FieldCryptoService', () => {
  let crypto: FieldCryptoService;

  beforeEach(() => {
    crypto = buildService();
  });

  describe('encrypt/decrypt', () => {
    it('decifra de volta o valor original', () => {
      const cpf = '12345678900';
      expect(crypto.decrypt(crypto.encrypt(cpf))).toBe(cpf);
    });

    it('preserva acentos e caracteres especiais', () => {
      const value = 'Joao da Silva Junior — R$ 1.500,00 / ação';
      expect(crypto.decrypt(crypto.encrypt(value))).toBe(value);
    });

    it('gera saidas diferentes para a mesma entrada (IV aleatorio)', () => {
      const a = crypto.encrypt('12345678900');
      const b = crypto.encrypt('12345678900');
      expect(a).not.toBe(b);
      expect(crypto.decrypt(a)).toBe(crypto.decrypt(b));
    });

    it('grava com prefixo de versao e quatro segmentos', () => {
      const parts = crypto.encrypt('teste').split(':');
      expect(parts).toHaveLength(4);
      expect(parts[0]).toBe('v1');
    });

    it('rejeita conteudo adulterado (autenticacao GCM)', () => {
      const encrypted = crypto.encrypt('12345678900');
      const [version, iv, tag, payload] = encrypted.split(':');
      const tampered = Buffer.from(payload, 'base64');
      tampered[0] ^= 0xff;

      const corrupted = [version, iv, tag, tampered.toString('base64')].join(':');
      expect(() => crypto.decrypt(corrupted)).toThrow();
      expect(crypto.tryDecrypt(corrupted)).toBeNull();
    });

    it('rejeita formato desconhecido', () => {
      expect(() => crypto.decrypt('texto-puro')).toThrow(/formato desconhecido/i);
      expect(() => crypto.decrypt('v2:a:b:c')).toThrow(/formato desconhecido/i);
    });

    it('nao decifra com outra chave', () => {
      const encrypted = crypto.encrypt('12345678900');
      expect(buildService().tryDecrypt(encrypted)).toBeNull();
    });

    it('tryDecrypt aceita nulo e indefinido', () => {
      expect(crypto.tryDecrypt(null)).toBeNull();
      expect(crypto.tryDecrypt(undefined)).toBeNull();
    });
  });

  describe('blindIndex', () => {
    it('e deterministico', () => {
      expect(crypto.blindIndex('12345678900')).toBe(crypto.blindIndex('12345678900'));
    });

    it('normaliza a pontuacao do CPF', () => {
      expect(crypto.blindIndex('123.456.789-00')).toBe(crypto.blindIndex('12345678900'));
    });

    it('normaliza e-mail para minusculas quando pedido', () => {
      expect(crypto.blindIndex(' Joao@Clube.COM ', 'lowercase')).toBe(
        crypto.blindIndex('joao@clube.com', 'lowercase'),
      );
    });

    it('distingue valores diferentes', () => {
      expect(crypto.blindIndex('12345678900')).not.toBe(crypto.blindIndex('12345678901'));
    });

    it('difere entre chaves distintas (nao vaza entre instalacoes)', () => {
      expect(crypto.blindIndex('12345678900')).not.toBe(buildService().blindIndex('12345678900'));
    });
  });

  describe('safeCompare', () => {
    it('compara valores iguais', () => {
      expect(crypto.safeCompare('abc123', 'abc123')).toBe(true);
    });

    it('rejeita valores diferentes e tamanhos diferentes', () => {
      expect(crypto.safeCompare('abc123', 'abc124')).toBe(false);
      expect(crypto.safeCompare('abc', 'abcdef')).toBe(false);
    });
  });

  describe('hashToken e randomToken', () => {
    it('hash e deterministico', () => {
      expect(crypto.hashToken('token')).toBe(crypto.hashToken('token'));
    });

    it('randomToken nao repete', () => {
      const tokens = new Set(Array.from({ length: 50 }, () => crypto.randomToken()));
      expect(tokens.size).toBe(50);
    });
  });
});
