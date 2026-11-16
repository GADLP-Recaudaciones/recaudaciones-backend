import { PartialType } from '@nestjs/swagger';
import { CreateMuebleDto } from './create-mueble.dto';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: update-mueble.dto.ts
 * Descripción:
 * Define los campos actualizables de un mueble.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateMuebleDto extends PartialType(CreateMuebleDto) {}