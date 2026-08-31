import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import { TwoFactorService } from './two-factor.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';

@Module({
  // Sem segredo padrao: cada tipo de token e assinado com a sua propria chave,
  // informada explicitamente no `TokenService`.
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, TokenService, TwoFactorService, JwtAuthGuard, PermissionsGuard],
  exports: [AuthService, TokenService, TwoFactorService, JwtAuthGuard, PermissionsGuard],
})
export class AuthModule {}
