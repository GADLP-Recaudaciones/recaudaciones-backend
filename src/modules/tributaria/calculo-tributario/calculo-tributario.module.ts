import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CalculoTributario } from './entities/calculo-tributario.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { Alicuota } from '../alicuota/entities/alicuota.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CalculoTributarioController } from './calculo-tributario.controller';
import { CalculoTributarioService } from './calculo-tributario.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Ufv } from 'src/modules/catalogo/ufv/entities/ufv.entity';
import { Calendario } from 'src/modules/catalogo/calendario/entities/calendario.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { SujetoTransmision } from '../sujeto-transmision/entities/sujeto-transmision.entity';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: calculo-tributario.module.ts
 * Descripción:
 * Registra la entidad, el controller y el service del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      CalculoTributario,
      Transmision,
      Alicuota,
      SubtipoTramite,
      Usuario,
      Ufv,
      Calendario,
      Pago,
      SujetoTransmision,
    ]),
  ],
  controllers: [CalculoTributarioController],
  providers: [CalculoTributarioService],
  exports: [CalculoTributarioService],
})
export class CalculoTributarioModule {}
