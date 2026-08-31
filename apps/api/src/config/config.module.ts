import { Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import * as path from 'node:path';
import { AppConfigService } from './app-config.service';
import { validateEnv } from './env.schema';

/**
 * O `.env` fica na raiz do monorepo (um unico arquivo para toda a stack).
 * Em container as variaveis chegam pelo ambiente e a lista abaixo simplesmente
 * nao encontra arquivo nenhum — o que e o comportamento desejado.
 */
const envFilePath = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
];

@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath,
      validate: validateEnv,
    }),
  ],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
