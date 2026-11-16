import { Module } from '@nestjs/common';
import { AplicacionPagoService } from './aplicacion-pago.service';
import { AplicacionPagoController } from './aplicacion-pago.controller';
import { UsuarioModule } from 'src/modules/seguridad/usuario/usuario.module';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { Pago } from '../pago/entities/pago.entity';
import { AplicacionPago } from './entities/aplicacion-pago.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Calculo } from 'src/modules/calculo/entities/calculo.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([AplicacionPago, Pago, Liquidacion, Calculo]),
    UsuarioModule,
  ],
  controllers: [AplicacionPagoController],
  providers: [AplicacionPagoService],
})
export class AplicacionPagoModule {}
