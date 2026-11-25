import { Module } from '@nestjs/common';
import { RequisitoEntregadoService } from './requisito-entregado.service';
import { RequisitoEntregadoController } from './requisito-entregado.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequisitoEntregado } from './entities/requisito-entregado.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { ArancelRequisito } from 'src/modules/arancel/arancel-requisito/entities/arancel-requisito.entity';
import { IngresoTramite } from '../ingreso-tramite/entities/ingreso-tramite.entity';
import { TramiteAdjunto } from '../tramite-vut-adjuntos/entities/tramite-vut-adjunto.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RequisitoEntregado,
      Tramite,
      Usuario,
      ArancelRequisito,
      IngresoTramite,
      TramiteAdjunto,
    ]),
  ],
  controllers: [RequisitoEntregadoController],
  providers: [RequisitoEntregadoService],
})
export class RequisitoEntregadoModule {}
