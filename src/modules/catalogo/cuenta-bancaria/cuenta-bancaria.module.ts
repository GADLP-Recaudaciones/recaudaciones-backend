import { Module } from '@nestjs/common';
import { CuentaBancariaService } from './cuenta-bancaria.service';
import { CuentaBancariaController } from './cuenta-bancaria.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CuentaBancaria } from './entities/cuenta-bancaria.entity';
import { Banco } from '../banco/entities/banco.entity';
import { BancoModule } from '../banco/banco.module';
import { UnidadOrganizacionalModule } from 'src/modules/seguridad/unidad-organizacional/unidad-organizacional.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CuentaBancaria, Banco]),
    BancoModule,
    UnidadOrganizacionalModule,
  ],
  controllers: [CuentaBancariaController],
  providers: [CuentaBancariaService],
  exports: [CuentaBancariaService],
})
export class CuentaBancariaModule {}
