import { Module } from '@nestjs/common';
import { ArancelTarifaService } from './arancel-tarifa.service';
import { ArancelTarifaController } from './arancel-tarifa.controller';

@Module({
  controllers: [ArancelTarifaController],
  providers: [ArancelTarifaService],
})
export class ArancelTarifaModule {}
