import { Module } from '@nestjs/common';
import { PagoService } from './pago.service';
import { PagoController } from './pago.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Pago } from './entities/pago.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Cotizacion } from 'src/modules/tramite-vut/cotizacion/entities/cotizacion.entity';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';
import { CuentaBancariaModule } from 'src/modules/catalogo/cuenta-bancaria/cuenta-bancaria.module';
import { UsuarioModule } from 'src/modules/seguridad/usuario/usuario.module';
import { CotizacionModule } from 'src/modules/tramite-vut/cotizacion/cotizacion.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Pago, Usuario, Cotizacion, CuentaBancaria]),
    CuentaBancariaModule,
    UsuarioModule,
    CotizacionModule,
  ],
  controllers: [PagoController],
  providers: [PagoService],
  exports: [PagoService],
})
export class PagoModule {}
