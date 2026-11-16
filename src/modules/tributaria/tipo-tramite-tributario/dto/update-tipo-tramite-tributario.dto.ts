import { PartialType } from '@nestjs/swagger';
import { CreateTipoTramiteTributarioDto } from './create-tipo-tramite-tributario.dto';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: update-tipo-tramite-tributario.dto.ts
 * Descripción:
 * Define los campos actualizables de un tipo de trámite tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateTipoTramiteTributarioDto extends PartialType(
  CreateTipoTramiteTributarioDto,
) {}