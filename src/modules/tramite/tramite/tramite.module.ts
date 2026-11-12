import { Module } from '@nestjs/common';
import { TramiteService } from './tramite.service';
import { TramiteController } from './tramite.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tramite } from './entities/tramite.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Tramite, Liquidacion])],
  controllers: [TramiteController],
  providers: [TramiteService],
})
export class TramiteModule {}
