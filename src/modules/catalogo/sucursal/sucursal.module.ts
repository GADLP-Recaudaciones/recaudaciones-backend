import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SucursalService } from './sucursal.service';
import { SucursalController } from './sucursal.controller';
import { Sucursal } from './entities/sucursal.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Sucursal, Usuario])],
  controllers: [SucursalController],
  providers: [SucursalService],
  exports: [SucursalService],
})
export class SucursalModule {}