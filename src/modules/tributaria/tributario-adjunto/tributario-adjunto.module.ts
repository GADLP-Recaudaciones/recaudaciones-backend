import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TributarioAdjunto } from './entities/tributario-adjunto.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { TributarioAdjuntoController } from './tributario-adjunto.controller';
import { TributarioAdjuntoService } from './tributario-adjunto.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { RequisitoTransmision } from '../requisito-transmision/entities/requisito-transmision.entity';

/**
 * Módulo: Tributaria - Adjunto
 * Archivo: tributario-adjunto.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      TributarioAdjunto,
      Transmision,
      RequisitoTransmision,
      Usuario,
    ]),
  ],
  controllers: [TributarioAdjuntoController],
  providers: [TributarioAdjuntoService],
  exports: [TributarioAdjuntoService],
})
export class TributarioAdjuntoModule {}
