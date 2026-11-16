import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Alicuota } from './entities/alicuota.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { AlicuotaController } from './alicuota.controller';
import { AlicuotaService } from './alicuota.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: alicuota.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Alicuota, SubtipoTramite, Usuario]),
  ],
  controllers: [AlicuotaController],
  providers: [AlicuotaService],
  exports: [AlicuotaService],
})
export class AlicuotaModule {}