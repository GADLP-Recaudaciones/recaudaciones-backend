import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RequisitoTributario } from './entities/requisito-tributario.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';
import { RequisitoTributarioController } from './requisito-tributario.controller';
import { RequisitoTributarioService } from './requisito-tributario.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: requisito-tributario.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      RequisitoTributario,
      SubtipoTramite,
      TipoTramite,
      Requisito,
      Usuario,
    ]),
  ],
  controllers: [RequisitoTributarioController],
  providers: [RequisitoTributarioService],
  exports: [RequisitoTributarioService],
})
export class RequisitoTributarioModule {}
