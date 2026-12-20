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
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { RequisitoTributario } from '../requisito-tributario/entities/requisito-tributario.entity';
import { RequisitoTransmision } from '../requisito-transmision/entities/requisito-transmision.entity';
import { CalculoTributarioModule } from '../calculo-tributario/calculo-tributario.module';
import { CalculoTributario } from '../calculo-tributario/entities/calculo-tributario.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { SujetoTransmision } from '../sujeto-transmision/entities/sujeto-transmision.entity';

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
      TipoTramite,
      PersonaNatural,
      PersonaJuridica,
      RequisitoTributario,
      RequisitoTransmision,
      CalculoTributario,
      Pago,
      SujetoTransmision,
    ]),
    CalculoTributarioModule,
  ],
  controllers: [TransmisionController],
  providers: [TransmisionService],
  exports: [TransmisionService],
})
export class TransmisionModule {}
