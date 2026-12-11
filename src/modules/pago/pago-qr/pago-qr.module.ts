import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';

import { PagoQrController } from './pago-qr.controller';
import { PagoQrService } from './pago-qr.service';

/**
 * Módulo del Pago QR (DEMO).
 *
 * AISLADO: no modifica PagoModule.
 * Para eliminar: borrar esta carpeta + quitar PagoQrModule de app.module.ts.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Pago, Tramite, Liquidacion, IngresoTramite, Transmision, CalculoTributario]),
  ],
  controllers: [PagoQrController],
  providers: [PagoQrService],
})
export class PagoQrModule {}