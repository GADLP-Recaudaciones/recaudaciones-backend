import { Module } from '@nestjs/common';
import { LiquidacionDetalleService } from './liquidicacion-detalle.service';
import { LiquidacionDetalleController } from './liquidicacion-detalle.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LiquidacionDetalle } from './entities/liquidicacion-detalle.entity';
import { Liquidacion } from '../liquidacion/entities/liquidacion.entity';
import { ArancelTarifa as Tarifa } from 'src/modules/arancel/arancel-tarifa/entities/arancel-tarifa.entity';
import { ArancelTarifaModule } from 'src/modules/arancel/arancel-tarifa/arancel-tarifa.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([LiquidacionDetalle, Liquidacion, Tarifa]),
    ArancelTarifaModule,
  ],
  controllers: [LiquidacionDetalleController],
  providers: [LiquidacionDetalleService],
  exports: [LiquidacionDetalleService],
})
export class LiquidicacionDetalleModule {}
