import { Module } from '@nestjs/common';
import { PagoService } from './pago.service';
import { PagoController } from './pago.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pago } from './entities/pago.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pago, CuentaBancaria, Tramite]),
  ],
  controllers: [PagoController],
  providers: [PagoService],
  exports: [PagoService],
})
export class PagoModule {}
