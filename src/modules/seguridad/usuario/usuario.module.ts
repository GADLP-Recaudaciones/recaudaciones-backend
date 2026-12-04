import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Usuario } from './entities/usuario.entity';
import { UsuarioUnidadOrganizacional } from '../usuario-unidad-organizacional/entities/usuario-unidad-organizacional.entity';
import { UsuarioController } from './usuario.controller';
import { UsuarioService } from './usuario.service';
import { UnidadOrganizacionalModule } from '../unidad-organizacional/unidad-organizacional.module';
import { SucursalModule } from 'src/modules/catalogo/sucursal/sucursal.module';

/**
 * Módulo: Seguridad / Usuario
 * Archivo: usuario.module.ts
 *
 * Descripción:
 * Registra la entidad, el Controller y el Service
 * necesarios para gestionar usuarios.
 *
 * Fecha de creación: 2026-11-10
 * Autor: Oscar Canchari
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Usuario, UsuarioUnidadOrganizacional]),
    UnidadOrganizacionalModule,
    SucursalModule,
  ],
  controllers: [UsuarioController],
  providers: [UsuarioService],
  exports: [UsuarioService],
})
export class UsuarioModule {}