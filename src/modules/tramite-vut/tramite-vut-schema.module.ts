import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IngresoTramite } from './ingreso-tramite/entities/ingreso-tramite.entity';
import { Liquidacion } from './liquidacion/entities/liquidacion.entity';
import { DetalleLiquidacion } from './detalle-liquidacion/entities/detalle-liquidacion.entity';
import { RequisitoEntregado } from './requisito-entregado/entities/requisito-entregado.entity';
import { TramiteAdjunto } from './tramite-vut-adjuntos/entities/tramite-vut-adjunto.entity';

@Module({
  imports: [TypeOrmModule.forFeature([IngresoTramite, Liquidacion, DetalleLiquidacion, RequisitoEntregado, TramiteAdjunto])],
})
export class TramiteVutSchemaModule {}
