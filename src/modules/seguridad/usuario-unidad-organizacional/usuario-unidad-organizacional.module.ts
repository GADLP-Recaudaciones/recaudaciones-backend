import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsuarioUnidadOrganizacional } from './entities/usuario-unidad-organizacional.entity';
import { Usuario } from '../usuario/entities/usuario.entity';
import { UnidadOrganizacional } from '../unidad-organizacional/entities/unidad-organizacional.entity';

import { UsuarioUnidadOrganizacionalService } from './usuario-unidad-organizacional.service';
import { UsuarioUnidadOrganizacionalController } from './usuario-unidad-organizacional.controller';

/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: usuario-unidad-organizacional.module.ts
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UsuarioUnidadOrganizacional,
      Usuario,
      UnidadOrganizacional,
    ]),
  ],
  controllers: [UsuarioUnidadOrganizacionalController],
  providers: [UsuarioUnidadOrganizacionalService],
  exports: [UsuarioUnidadOrganizacionalService],
})
export class UsuarioUnidadOrganizacionalModule {}