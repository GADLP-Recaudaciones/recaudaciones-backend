import { Module } from '@nestjs/common';
import { ArancelTarifaService } from './arancel-tarifa.service';
import { ArancelTarifaController } from './arancel-tarifa.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelTarifa } from './entities/arancel-tarifa.entity';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ArancelTarifa, ArancelDetalle])],
  controllers: [ArancelTarifaController],
  providers: [ArancelTarifaService],
})
export class ArancelTarifaModule {}
