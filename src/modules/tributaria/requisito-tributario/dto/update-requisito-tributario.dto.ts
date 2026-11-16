import { PartialType } from '@nestjs/swagger';
import { CreateRequisitoTributarioDto } from './create-requisito-tributario.dto';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: update-requisito-tributario.dto.ts
 * Descripción:
 * Define los campos actualizables de un requisito tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateRequisitoTributarioDto extends PartialType(
  CreateRequisitoTributarioDto,
) {}