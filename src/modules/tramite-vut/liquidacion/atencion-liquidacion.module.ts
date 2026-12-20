import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelTarifa } from 'src/modules/arancel/arancel-tarifa/entities/arancel-tarifa.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { DetalleLiquidacion } from '../detalle-liquidacion/entities/detalle-liquidacion.entity';
import { IngresoTramite } from '../ingreso-tramite/entities/ingreso-tramite.entity';
import { RequisitoEntregado } from '../requisito-entregado/entities/requisito-entregado.entity';
import { Liquidacion } from './entities/liquidacion.entity';
import { AtencionLiquidacionController } from './atencion-liquidacion.controller';
import { AtencionLiquidacionService } from './atencion-liquidacion.service';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { TramitePersona } from 'src/modules/tramite/tramite-persona/entities/tramite-persona.entity';
import { ArancelCalculoModule } from 'src/modules/arancel/arancel-calculo/arancel-calculo.module';
import { ArancelDetalleRelacion } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle-relacion.entity';
import { LiquidacionPdfBuilder } from './pdf/liquidacion-pdf.builder';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';

@Module({
  imports: [
    ArancelCalculoModule,
    TypeOrmModule.forFeature([
      ArancelDetalle,
      ArancelTarifa,
      DetalleLiquidacion,
      IngresoTramite,
      Liquidacion,
      RequisitoEntregado,
      Tramite,
      TramitePersona,
      ArancelDetalleRelacion,
      Usuario,
      CuentaBancaria,
      Pago,
    ]),
  ],
  controllers: [AtencionLiquidacionController],
  providers: [AtencionLiquidacionService, LiquidacionPdfBuilder],
})
export class AtencionLiquidacionModule {}
