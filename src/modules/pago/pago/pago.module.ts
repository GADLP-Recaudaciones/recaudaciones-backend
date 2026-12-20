import { Module } from '@nestjs/common';
import { PagoService } from './pago.service';
import { PagoController } from './pago.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pago } from './entities/pago.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { CalculoTributarioModule } from 'src/modules/tributaria/calculo-tributario/calculo-tributario.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pago, CuentaBancaria, Tramite, Transmision, CalculoTributario, Liquidacion]),
    CalculoTributarioModule,
  ],
  controllers: [PagoController],
  providers: [PagoService],
  exports: [PagoService],
})
export class PagoModule {}
