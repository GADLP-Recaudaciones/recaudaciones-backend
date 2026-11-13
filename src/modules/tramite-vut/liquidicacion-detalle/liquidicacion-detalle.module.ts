import { Module } from '@nestjs/common';
import { LiquidacionDetalleService } from './liquidicacion-detalle.service';
import { LiquidacionDetalleController } from './liquidicacion-detalle.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LiquidacionDetalle } from './entities/liquidicacion-detalle.entity';
import { Liquidacion } from '../liquidacion/entities/liquidacion.entity';
import { Tarifa } from 'src/modules/arancel/tarifa/entities/tarifa.entity';
import { TarifaModule } from 'src/modules/arancel/tarifa/tarifa.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([LiquidacionDetalle, Liquidacion, Tarifa]),
    TarifaModule,
  ],
  controllers: [LiquidacionDetalleController],
  providers: [LiquidacionDetalleService],
  exports: [LiquidacionDetalleService],
})
export class LiquidicacionDetalleModule {}
