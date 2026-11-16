import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SujetoTransmision } from './entities/sujeto-transmision.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { SujetoTransmisionController } from './sujeto-transmision.controller';
import { SujetoTransmisionService } from './sujeto-transmision.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: sujeto-transmision.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      SujetoTransmision,
      Transmision,
      PersonaNatural,
      PersonaJuridica,
      Usuario,
    ]),
  ],
  controllers: [SujetoTransmisionController],
  providers: [SujetoTransmisionService],
  exports: [SujetoTransmisionService],
})
export class SujetoTransmisionModule {}