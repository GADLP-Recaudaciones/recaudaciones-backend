import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoTramite } from './entities/tipo-tramite.entity';
import { TipoTramiteController } from './tipo-tramite.controller';
import { TipoTramiteService } from './tipo-tramite.service';
import { UnidadOrganizacional } from 'src/modules/seguridad/unidad-organizacional/entities/unidad-organizacional.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([TipoTramite, UnidadOrganizacional]),
  ],
  controllers: [TipoTramiteController],
  providers: [TipoTramiteService],
  exports: [TipoTramiteService],
})
export class TipoTramiteModule {}