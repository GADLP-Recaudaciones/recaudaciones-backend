import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RequisitoTransmision } from './entities/requisito-transmision.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { RequisitoTributario } from '../requisito-tributario/entities/requisito-tributario.entity';
import { RequisitoTransmisionController } from './requisito-transmision.controller';
import { RequisitoTransmisionService } from './requisito-transmision.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: requisito-transmision.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      RequisitoTransmision,
      Transmision,
      RequisitoTributario,
      SubtipoTramite,
      Usuario,
    ]),
  ],
  controllers: [RequisitoTransmisionController],
  providers: [RequisitoTransmisionService],
  exports: [RequisitoTransmisionService],
})
export class RequisitoTransmisionModule {}
