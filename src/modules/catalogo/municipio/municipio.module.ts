import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { DepartamentoMunicipio } from './entities/departamento.entity';
import { Municipio } from './entities/municipio.entity';
import { ProvinciaMunicipio } from './entities/provincia.entity';
import { MunicipioController } from './municipio.controller';
import { MunicipioService } from './municipio.service';

@Module({
  imports: [TypeOrmModule.forFeature([Municipio, ProvinciaMunicipio, DepartamentoMunicipio, Usuario])],
  controllers: [MunicipioController],
  providers: [MunicipioService],
  exports: [MunicipioService],
})
export class MunicipioModule {}
