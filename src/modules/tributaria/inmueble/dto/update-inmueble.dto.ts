import { PartialType } from '@nestjs/swagger';
import { CreateInmuebleDto } from './create-inmueble.dto';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: update-inmueble.dto.ts
 * Descripción:
 * Define los campos actualizables de un inmueble.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateInmuebleDto extends PartialType(CreateInmuebleDto) {}