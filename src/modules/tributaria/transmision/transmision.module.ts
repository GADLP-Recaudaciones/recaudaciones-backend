import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Transmision } from './entities/transmision.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { Inmueble } from '../inmueble/entities/inmueble.entity';
import { Mueble } from '../mueble/entities/mueble.entity';
import { TransmisionController } from './transmision.controller';
import { TransmisionService } from './transmision.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: transmision.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Transmision,
      Tramite,
      SubtipoTramite,
      Inmueble,
      Mueble,
      Usuario,
    ]),
  ],
  controllers: [TransmisionController],
  providers: [TransmisionService],
  exports: [TransmisionService],
})
export class TransmisionModule {}