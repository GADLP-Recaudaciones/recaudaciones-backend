import { Module } from '@nestjs/common';
import { CotizacionDetalleService } from './cotizacion-detalle.service';
import { CotizacionDetalleController } from './cotizacion-detalle.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CotizacionDetalle } from './entities/cotizacion-detalle.entity';
import { Cotizacion } from '../cotizacion/entities/cotizacion.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { Tarifa } from 'src/modules/arancel/tarifa/entities/tarifa.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CotizacionDetalle,
      Cotizacion,
      ArancelDetalle,
      Tarifa,
      Usuario,
    ]),
  ],
  controllers: [CotizacionDetalleController],
  providers: [CotizacionDetalleService],
})
export class CotizacionDetalleModule {}
