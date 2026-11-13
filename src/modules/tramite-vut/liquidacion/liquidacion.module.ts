import { Module } from '@nestjs/common';
import { LiquidacionService } from './liquidacion.service';
import { LiquidacionController } from './liquidacion.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Liquidacion } from './entities/liquidacion.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { LiquidacionDetalle } from '../liquidicacion-detalle/entities/liquidicacion-detalle.entity';
import { LiquidicacionDetalleModule } from '../liquidicacion-detalle/liquidicacion-detalle.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Liquidacion,
      Tramite,
      Usuario,
      LiquidacionDetalle,
    ]),
    LiquidicacionDetalleModule,
  ],
  controllers: [LiquidacionController],
  providers: [LiquidacionService],
})
export class LiquidacionModule {}
