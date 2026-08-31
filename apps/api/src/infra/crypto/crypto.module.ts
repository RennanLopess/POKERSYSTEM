import { Global, Module } from '@nestjs/common';
import { FieldCryptoService } from './field-crypto.service';
import { PasswordService } from './password.service';

@Global()
@Module({
  providers: [FieldCryptoService, PasswordService],
  exports: [FieldCryptoService, PasswordService],
})
export class CryptoModule {}
