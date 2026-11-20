import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CotizacionController } from './cotizacion.controller';
import { CotizacionService } from './cotizacion.service';
import { Cotizacion } from './entities/cotizacion.entity';
import { TramiteModule } from 'src/modules/tramite/tramite/tramite.module';
import { ArancelDetalleModule } from 'src/modules/arancel/arancel-detalle/arancel-detalle.module';
import { ArancelTarifaModule } from 'src/modules/arancel/arancel-tarifa/arancel-tarifa.module';
import { CotizacionDetalleModule } from '../cotizacion-detalle/cotizacion-detalle.module';
import { ArancelTarifa as Tarifa } from 'src/modules/arancel/arancel-tarifa/entities/arancel-tarifa.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { CotizacionDetalle } from '../cotizacion-detalle/entities/cotizacion-detalle.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Cotizacion,
      Tarifa,
      ArancelDetalle,
      CotizacionDetalle,
      Usuario,
    ]),
    TramiteModule,
    ArancelDetalleModule,
    ArancelTarifaModule,
    forwardRef(() => CotizacionDetalleModule),
  ],
  controllers: [CotizacionController],
  providers: [CotizacionService],
  exports: [CotizacionService],
})
export class CotizacionModule {}
