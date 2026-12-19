import { Module } from '@nestjs/common';
import { LiquidacionService } from './liquidacion.service';
import { LiquidacionController } from './liquidacion.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Liquidacion } from './entities/liquidacion.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { LiquidacionDetalle } from '../liquidicacion-detalle/entities/liquidicacion-detalle.entity';
import { LiquidicacionDetalleModule } from '../liquidicacion-detalle/liquidicacion-detalle.module';
import { ArancelTarifaModule } from 'src/modules/arancel/arancel-tarifa/arancel-tarifa.module';
import { ArancelDetalleModule } from 'src/modules/arancel/arancel-detalle/arancel-detalle.module';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Liquidacion,
      Tramite,
      Usuario,
      LiquidacionDetalle,
      Pago,
    ]),
    LiquidicacionDetalleModule,
    ArancelTarifaModule,
    ArancelDetalleModule,
  ],
  controllers: [LiquidacionController],
  providers: [LiquidacionService],
})
export class LiquidacionModule {}
