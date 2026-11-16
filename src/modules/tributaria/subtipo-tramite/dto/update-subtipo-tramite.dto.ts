import { PartialType } from '@nestjs/swagger';
import { CreateSubtipoTramiteDto } from './create-subtipo-tramite.dto';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: update-subtipo-tramite.dto.ts
 * Descripción:
 * Define los campos actualizables de un subtipo de trámite.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateSubtipoTramiteDto extends PartialType(
  CreateSubtipoTramiteDto,
) {}