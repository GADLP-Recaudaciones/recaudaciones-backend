import { Module } from '@nestjs/common';
import { ArancelCalculoDetalleService } from './arancel-calculo-detalles.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArancelCalculoDetalle } from './entities/arancel-calculo-detalle.entity';
import { ArancelCalculo } from '../arancel-calculo/entities/arancel-calculo.entity';
import { ArancelCalculoDetalleController } from './arancel-calculo-detalles.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ArancelCalculoDetalle, ArancelCalculo])],
  controllers: [ArancelCalculoDetalleController],
  providers: [ArancelCalculoDetalleService],
  exports: [ArancelCalculoDetalleService],
})
export class ArancelCalculoDetallesModule {}
