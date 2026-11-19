import { Module } from '@nestjs/common';
import { ArancelRequisitoService } from './arancel-requisito.service';
import { ArancelRequisitoController } from './arancel-requisito.controller';

@Module({
  controllers: [ArancelRequisitoController],
  providers: [ArancelRequisitoService],
})
export class ArancelRequisitoModule {}
