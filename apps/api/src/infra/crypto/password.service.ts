import { Injectable, Logger } from '@nestjs/common';
import { Algorithm, hash, verify } from '@node-rs/argon2';

/**
 * Hashing de senhas com Argon2id.
 *
 * Parametros seguindo a recomendacao do OWASP (2024): 19 MiB de memoria,
 * 2 iteracoes e paralelismo 1. O `@node-rs/argon2` traz binarios pre-compilados,
 * evitando a necessidade de toolchain C++ para instalar o projeto.
 */
@Injectable()
export class PasswordService {
  private readonly logger = new Logger(PasswordService.name);

  private readonly options = {
    algorithm: Algorithm.Argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  };

  async hash(plain: string): Promise<string> {
    return hash(plain, this.options);
  }

  /**
   * Verifica a senha. Devolve `false` em qualquer falha (hash corrompido,
   * formato desconhecido) em vez de lancar — quem chama trata como credencial
   * invalida, sem vazar detalhe interno.
   */
  async verify(hashed: string, plain: string): Promise<boolean> {
    try {
      return await verify(hashed, plain);
    } catch (error) {
      this.logger.warn(`Falha ao verificar hash de senha: ${(error as Error).message}`);
      return false;
    }
  }
}
