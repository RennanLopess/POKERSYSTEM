import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';
import { PASSWORD_MIN_LENGTH } from '@stackhouse/shared-types';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class LoginDto {
  @ApiProperty({ description: 'E-mail ou nome de usuario.', example: 'admin@stackhouse.local' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Informe o e-mail ou nome de usuario.' })
  identifier!: string;

  @ApiProperty({ description: 'Senha do funcionario.' })
  @IsString()
  @IsNotEmpty({ message: 'Informe a senha.' })
  password!: string;

  @ApiPropertyOptional({
    description: 'Codigo TOTP de 6 digitos. Pode ser enviado junto ou em uma segunda chamada.',
    example: '123456',
  })
  @IsOptional()
  @Transform(trim)
  @IsString()
  twoFactorCode?: string;
}

export class TwoFactorChallengeDto {
  @ApiProperty({ description: 'Token temporario devolvido na etapa de senha.' })
  @IsString()
  @IsNotEmpty({ message: 'Token de verificacao ausente. Refaca o login.' })
  challengeToken!: string;

  @ApiProperty({ description: 'Codigo do aplicativo autenticador ou codigo de recuperacao.' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Informe o codigo de verificacao.' })
  code!: string;
}

export class TwoFactorSetupDto {
  @ApiPropertyOptional({
    description:
      'Token temporario do login, quando o 2FA esta sendo cadastrado antes do primeiro acesso.',
  })
  @IsOptional()
  @IsString()
  challengeToken?: string;
}

export class TwoFactorEnableDto {
  @ApiPropertyOptional({ description: 'Token temporario do login (primeiro acesso).' })
  @IsOptional()
  @IsString()
  challengeToken?: string;

  @ApiProperty({ description: 'Codigo de 6 digitos gerado pelo aplicativo autenticador.' })
  @Transform(trim)
  @IsString()
  @Matches(/^\d{6}$/, { message: 'O codigo deve ter exatamente 6 digitos.' })
  code!: string;
}

export class TwoFactorDisableDto {
  @ApiProperty({ description: 'Senha atual, exigida para desativar o 2FA.' })
  @IsString()
  @IsNotEmpty({ message: 'Informe sua senha atual.' })
  password!: string;

  @ApiProperty({ description: 'Codigo atual do aplicativo autenticador.' })
  @Transform(trim)
  @IsString()
  @Length(6, 9, { message: 'Informe o codigo do autenticador.' })
  code!: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token recebido no login.' })
  @IsString()
  @IsNotEmpty({ message: 'Token de renovacao ausente.' })
  refreshToken!: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty({ message: 'Informe a senha atual.' })
  currentPassword!: string;

  @ApiProperty({ minLength: PASSWORD_MIN_LENGTH })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, {
    message: `A nova senha deve ter no minimo ${PASSWORD_MIN_LENGTH} caracteres.`,
  })
  newPassword!: string;
}
