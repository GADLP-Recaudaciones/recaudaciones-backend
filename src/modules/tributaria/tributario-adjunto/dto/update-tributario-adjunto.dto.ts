import { PartialType } from '@nestjs/swagger';
import { CreateTributarioAdjuntoDto } from './create-tributario-adjunto.dto';

/**
 * Módulo: Tributaria - Adjunto
 * Archivo: update-tributario-adjunto.dto.ts
 * Descripción:
 * Define los campos actualizables de un adjunto.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateTributarioAdjuntoDto extends PartialType(
  CreateTributarioAdjuntoDto,
) {}