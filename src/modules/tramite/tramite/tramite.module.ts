import { Module } from '@nestjs/common';
import { TramiteService } from './tramite.service';
import { TramiteController } from './tramite.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tramite } from './entities/tramite.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { ArancelDetalleModule } from 'src/modules/arancel/arancel-detalle/arancel-detalle.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tramite, Liquidacion]),
    ArancelDetalleModule,
  ],
  controllers: [TramiteController],
  providers: [TramiteService],
  exports: [TramiteService],
})
export class TramiteModule {}
