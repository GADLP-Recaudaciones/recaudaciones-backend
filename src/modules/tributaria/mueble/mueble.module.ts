import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Mueble } from './entities/mueble.entity';
import { MuebleController } from './mueble.controller';
import { MuebleService } from './mueble.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: mueble.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [TypeOrmModule.forFeature([Mueble, Usuario])],
  controllers: [MuebleController],
  providers: [MuebleService],
  exports: [MuebleService],
})
export class MuebleModule {}