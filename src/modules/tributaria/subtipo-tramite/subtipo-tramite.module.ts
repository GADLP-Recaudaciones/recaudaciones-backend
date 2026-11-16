import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SubtipoTramite } from './entities/subtipo-tramite.entity';
import { TipoTramiteTributario } from '../tipo-tramite-tributario/entities/tipo-tramite-tributario.entity';
import { SubtipoTramiteController } from './subtipo-tramite.controller';
import { SubtipoTramiteService } from './subtipo-tramite.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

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
    TypeOrmModule.forFeature([SubtipoTramite, TipoTramiteTributario, Usuario]),
  ],
  controllers: [SubtipoTramiteController],
  providers: [SubtipoTramiteService],
  exports: [SubtipoTramiteService],
})
export class SubtipoTramiteModule {}