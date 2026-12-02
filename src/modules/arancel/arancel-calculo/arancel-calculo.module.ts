import { Module } from '@nestjs/common';
import { ArancelCalculoService } from './arancel-calculo.service';
import { ArancelCalculoController } from './arancel-calculo.controller';
import { ArancelCalculoDetallesModule } from '../arancel-calculo-detalles/arancel-calculo-detalles.module';
import { ArancelDetalleModule } from '../arancel-detalle/arancel-detalle.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';
import { ArancelCalculo } from './entities/arancel-calculo.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ArancelDetalle, ArancelCalculo]),
    ArancelCalculoDetallesModule,
    ArancelDetalleModule,
  ],
  controllers: [ArancelCalculoController],
  providers: [ArancelCalculoService],
  exports: [ArancelCalculoService],
})
export class ArancelCalculoModule {}
