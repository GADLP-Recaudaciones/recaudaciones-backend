import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { TramiteAdjunto } from './entities/tramite-vut-adjunto.entity';
import { TramiteModule } from 'src/modules/tramite/tramite/tramite.module';
import { TramiteAdjuntoController } from './tramite-vut-adjuntos.controller';
import { TramiteAdjuntoService } from './tramite-vut-adjuntos.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, Tramite, TramiteAdjunto]),
    TramiteModule,
  ],
  controllers: [TramiteAdjuntoController],
  providers: [TramiteAdjuntoService],
})
export class TramiteVutAdjuntosModule {}
