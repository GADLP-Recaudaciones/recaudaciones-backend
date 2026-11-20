import { Module } from '@nestjs/common';
import { CotizacionDetalleService } from './cotizacion-detalle.service';
import { CotizacionDetalleController } from './cotizacion-detalle.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CotizacionDetalle } from './entities/cotizacion-detalle.entity';
import { Cotizacion } from '../cotizacion/entities/cotizacion.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { ArancelTarifa as Tarifa } from 'src/modules/arancel/arancel-tarifa/entities/arancel-tarifa.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CotizacionModule } from '../cotizacion/cotizacion.module';
import { ArancelDetalleModule } from 'src/modules/arancel/arancel-detalle/arancel-detalle.module';
import { ArancelTarifaModule } from 'src/modules/arancel/arancel-tarifa/arancel-tarifa.module';
import { UsuarioModule } from 'src/modules/seguridad/usuario/usuario.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CotizacionDetalle,
      Cotizacion,
      ArancelDetalle,
      Tarifa,
      Usuario,
    ]),
    CotizacionModule,
    ArancelDetalleModule,
    ArancelTarifaModule,
    UsuarioModule,
  ],
  controllers: [CotizacionDetalleController],
  providers: [CotizacionDetalleService],
  exports: [CotizacionDetalleService],
})
export class CotizacionDetalleModule {}
