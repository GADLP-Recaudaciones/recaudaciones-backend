import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TipoTramiteTributario } from './entities/tipo-tramite-tributario.entity';
import { TipoTramiteTributarioController } from './tipo-tramite-tributario.controller';
import { TipoTramiteTributarioService } from './tipo-tramite-tributario.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: tipo-tramite-tributario.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [TypeOrmModule.forFeature([TipoTramiteTributario, Usuario])],
  controllers: [TipoTramiteTributarioController],
  providers: [TipoTramiteTributarioService],
  exports: [TipoTramiteTributarioService],
})
export class TipoTramiteTributarioModule {}
