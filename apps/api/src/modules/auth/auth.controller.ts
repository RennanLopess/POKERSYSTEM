import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiErrorCode } from '@stackhouse/shared-types';
import type {
  AuthTokens,
  AuthenticatedUser,
  LoginResponse,
  TwoFactorEnableResponse,
  TwoFactorSetupResponse,
} from '@stackhouse/shared-types';
import { CurrentUser, Public, RequestMeta } from '../../common/decorators';
import { BusinessException } from '../../common/exceptions/business.exception';
import type { AuthContext, RequestMetadata } from '../../common/types/auth-context';
import { AuthService } from './auth.service';
import { TokenService } from './token.service';
import {
  ChangePasswordDto,
  LoginDto,
  RefreshTokenDto,
  TwoFactorChallengeDto,
  TwoFactorDisableDto,
  TwoFactorEnableDto,
  TwoFactorSetupDto,
} from './dto/auth.dto';

@ApiTags('Autenticacao')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  // Limite proprio, bem mais restrito que o global: 10 tentativas por minuto.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Autentica um funcionario',
    description:
      'Devolve os tokens de sessao ou, quando o perfil exige 2FA, um token temporario para a segunda etapa.',
  })
  login(@Body() dto: LoginDto, @RequestMeta() meta: RequestMetadata): Promise<LoginResponse> {
    return this.auth.login(dto.identifier, dto.password, dto.twoFactorCode, meta);
  }

  @Public()
  @Post('login/2fa')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Conclui o login informando o codigo de verificacao' })
  verifyTwoFactor(
    @Body() dto: TwoFactorChallengeDto,
    @RequestMeta() meta: RequestMetadata,
  ): Promise<LoginResponse> {
    return this.auth.verifyTwoFactor(dto.challengeToken, dto.code, meta);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renova o access token (rotaciona o refresh token)' })
  refresh(@Body() dto: RefreshTokenDto, @RequestMeta() meta: RequestMetadata): Promise<AuthTokens> {
    return this.auth.refresh(dto.refreshToken, meta);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Encerra a sessao atual' })
  logout(@Body() dto: RefreshTokenDto, @RequestMeta() meta: RequestMetadata): Promise<void> {
    return this.auth.logout(dto.refreshToken, meta);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Encerra todas as sessoes do usuario em todos os dispositivos' })
  logoutAll(@CurrentUser() user: AuthContext, @RequestMeta() meta: RequestMetadata): Promise<void> {
    return this.auth.logoutAll(user.userId, user.clubId, meta);
  }

  @Get('me')
  @ApiOperation({ summary: 'Dados do funcionario autenticado e suas permissoes' })
  me(@CurrentUser() user: AuthContext): Promise<AuthenticatedUser> {
    return this.auth.getProfile(user.userId);
  }

  @Post('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Altera a propria senha' })
  changePassword(
    @CurrentUser() user: AuthContext,
    @Body() dto: ChangePasswordDto,
    @RequestMeta() meta: RequestMetadata,
  ): Promise<void> {
    return this.auth.changePassword(user.userId, dto.currentPassword, dto.newPassword, meta);
  }

  // ── 2FA ───────────────────────────────────────────────────────────────────

  /**
   * Aceita duas origens: um usuario ja autenticado ativando o 2FA no perfil, ou
   * um usuario no primeiro acesso, que ainda nao tem sessao e chega com o
   * `challengeToken` devolvido pelo login.
   */
  @Public()
  @Post('2fa/setup')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Gera o segredo e o QR Code do segundo fator' })
  async setupTwoFactor(
    @Body() dto: TwoFactorSetupDto,
    @CurrentUser() user: AuthContext | undefined,
  ): Promise<TwoFactorSetupResponse> {
    const userId = await this.resolveUserId(dto.challengeToken, user);
    return this.auth.setupTwoFactor(userId);
  }

  @Public()
  @Post('2fa/enable')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Confirma o segundo fator e devolve os codigos de recuperacao' })
  async enableTwoFactor(
    @Body() dto: TwoFactorEnableDto,
    @CurrentUser() user: AuthContext | undefined,
    @RequestMeta() meta: RequestMetadata,
  ): Promise<TwoFactorEnableResponse> {
    const userId = await this.resolveUserId(dto.challengeToken, user);
    return this.auth.enableTwoFactor(userId, dto.code, meta);
  }

  @Post('2fa/disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desativa o segundo fator (exige senha e codigo atual)' })
  disableTwoFactor(
    @CurrentUser() user: AuthContext,
    @Body() dto: TwoFactorDisableDto,
    @RequestMeta() meta: RequestMetadata,
  ): Promise<void> {
    return this.auth.disableTwoFactor(user.userId, dto.password, dto.code, meta);
  }

  /**
   * Rotas de 2FA sao publicas porque tambem atendem o primeiro acesso. Aqui
   * resolvemos de onde vem a identidade: da sessao ativa ou do token de desafio.
   */
  private async resolveUserId(
    challengeToken: string | undefined,
    user: AuthContext | undefined,
  ): Promise<string> {
    if (user) return user.userId;

    if (!challengeToken) {
      throw BusinessException.unauthorized(
        ApiErrorCode.UNAUTHORIZED,
        'Faca login antes de configurar o segundo fator.',
      );
    }

    const payload = await this.tokens.verifyChallengeToken(challengeToken);
    if (payload.purpose !== 'TWO_FACTOR_SETUP') {
      throw BusinessException.unauthorized(
        ApiErrorCode.UNAUTHORIZED,
        'Token invalido para cadastro do segundo fator. Refaca o login.',
      );
    }

    return payload.sub;
  }
}
