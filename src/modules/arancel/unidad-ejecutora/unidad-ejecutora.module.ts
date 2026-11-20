import { Module } from '@nestjs/common';
import { UnidadEjecutoraService } from './unidad-ejecutora.service';
import { UnidadEjecutoraController } from './unidad-ejecutora.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UnidadEjecutora } from './entities/unidad-ejecutora.entity';
import { TipoArancel } from '../tipo-arancel/entities/tipo-arancel.entity';
import { UnidadOrganizacional } from 'src/modules/seguridad/unidad-organizacional/entities/unidad-organizacional.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UnidadEjecutora,
      TipoArancel,
      UnidadOrganizacional,
    ]),
  ],
  controllers: [UnidadEjecutoraController],
  providers: [UnidadEjecutoraService],
  exports: [UnidadEjecutoraService],
})
export class UnidadEjecutoraModule {}
