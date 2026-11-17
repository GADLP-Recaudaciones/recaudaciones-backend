import { Module } from '@nestjs/common';
import { UnidadOrganizacionalService } from './unidad-organizacional.service';
import { UnidadOrganizacionalController } from './unidad-organizacional.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UnidadOrganizacional } from './entities/unidad-organizacional.entity';
import { Usuario } from '../usuario/entities/usuario.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UnidadOrganizacional, Usuario])],
  controllers: [UnidadOrganizacionalController],
  providers: [UnidadOrganizacionalService],
  exports: [UnidadOrganizacionalService],
})
export class UnidadOrganizacionalModule {}
