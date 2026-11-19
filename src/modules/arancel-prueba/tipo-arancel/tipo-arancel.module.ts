import { Module } from '@nestjs/common';
import { TipoArancelService } from './tipo-arancel.service';
import { TipoArancelController } from './tipo-arancel.controller';

@Module({
  controllers: [TipoArancelController],
  providers: [TipoArancelService],
})
export class TipoArancelModule {}
