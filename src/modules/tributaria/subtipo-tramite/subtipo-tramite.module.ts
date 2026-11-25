import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SubtipoTramite } from './entities/subtipo-tramite.entity';
import { SubtipoTramiteController } from './subtipo-tramite.controller';
import { SubtipoTramiteService } from './subtipo-tramite.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: subtipo-tramite.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      SubtipoTramite,
      TipoTramite,
      Usuario,
    ]),
  ],
  controllers: [SubtipoTramiteController],
  providers: [SubtipoTramiteService],
  exports: [SubtipoTramiteService],
})
export class SubtipoTramiteModule {}
