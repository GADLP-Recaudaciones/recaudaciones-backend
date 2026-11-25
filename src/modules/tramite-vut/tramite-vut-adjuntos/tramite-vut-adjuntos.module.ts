import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TramiteAdjunto } from './entities/tramite-vut-adjunto.entity';
import { RequisitoEntregado } from '../requisito-entregado/entities/requisito-entregado.entity';
import { TramiteAdjuntoController } from './tramite-vut-adjuntos.controller';
import { TramiteAdjuntoService } from './tramite-vut-adjuntos.service';

@Module({
  imports: [TypeOrmModule.forFeature([RequisitoEntregado, TramiteAdjunto])],
  controllers: [TramiteAdjuntoController],
  providers: [TramiteAdjuntoService],
})
export class TramiteVutAdjuntosModule {}
