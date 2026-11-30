import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TramitePersona } from './entities/tramite-persona.entity';
import { TramitePersonaController } from './tramite-persona.controller';
import { TramitePersonaService } from './tramite-persona.service';

import { Tramite } from '../tramite/entities/tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TramitePersona,
      Tramite,
      PersonaNatural,
      PersonaJuridica,
    ]),
  ],
  controllers: [TramitePersonaController],
  providers: [TramitePersonaService],
  exports: [TramitePersonaService],
})
export class TramitePersonaModule {}