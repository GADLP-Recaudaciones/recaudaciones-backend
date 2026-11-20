import { Module } from '@nestjs/common';
import { RequisitoEntregadoService } from './requisito-entregado.service';
import { RequisitoEntregadoController } from './requisito-entregado.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RequisitoEntregado } from './entities/requisito-entregado.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { ArancelRequisito } from 'src/modules/arancel/arancel-requisito/entities/arancel-requisito.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RequisitoEntregado,
      Tramite,
      Usuario,
      ArancelRequisito,
    ]),
  ],
  controllers: [RequisitoEntregadoController],
  providers: [RequisitoEntregadoService],
})
export class RequisitoEntregadoModule {}
