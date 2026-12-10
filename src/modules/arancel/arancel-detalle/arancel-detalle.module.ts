import { Module } from '@nestjs/common';
import { ArancelDetalleService } from './arancel-detalle.service';
import { ArancelDetalleController } from './arancel-detalle.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelDetalle } from './entities/arancel-detalle.entity';
import { ArancelGeneral } from '../arancel-general/entities/arancel-general.entity';
import { UnidadEjecutora } from '../unidad-ejecutora/entities/unidad-ejecutora.entity';
import { ArancelRequisito } from '../arancel-requisito/entities/arancel-requisito.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';
import { ArancelDetalleRelacion } from './entities/arancel-detalle-relacion.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ArancelDetalle,
      ArancelGeneral,
      UnidadEjecutora,
      ArancelRequisito,
      Requisito,
      ArancelDetalleRelacion,
      IngresoTramite,
    ]),
  ],
  controllers: [ArancelDetalleController],
  providers: [ArancelDetalleService],
  exports: [ArancelDetalleService],
})
export class ArancelDetalleModule {}
