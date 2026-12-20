import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Inmueble } from './entities/inmueble.entity';
import { InmuebleController } from './inmueble.controller';
import { InmuebleService } from './inmueble.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Municipio } from 'src/modules/catalogo/municipio/entities/municipio.entity';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: inmueble.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Inmueble, Usuario, Municipio]),
  ],
  controllers: [InmuebleController],
  providers: [InmuebleService],
  exports: [InmuebleService],
})
export class InmuebleModule {}
