import { Module } from '@nestjs/common';
import { AplicacionPagoService } from './aplicacion-pago.service';
import { AplicacionPagoController } from './aplicacion-pago.controller';
import { UsuarioModule } from 'src/modules/seguridad/usuario/usuario.module';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { Pago } from '../pago/entities/pago.entity';
import { AplicacionPago } from './entities/aplicacion-pago.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';
import { CalculoTributarioModule } from 'src/modules/tributaria/calculo-tributario/calculo-tributario.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AplicacionPago,
      Pago,
      Liquidacion,
      CalculoTributario,
    ]),
    UsuarioModule,
    CalculoTributarioModule,
  ],
  controllers: [AplicacionPagoController],
  providers: [AplicacionPagoService],
})
export class AplicacionPagoModule {}
