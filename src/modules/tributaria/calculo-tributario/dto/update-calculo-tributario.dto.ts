import { PartialType } from '@nestjs/swagger';
import { CreateCalculoTributarioDto } from './create-calculo-tributario.dto';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: update-calculo-tributario.dto.ts
 * Descripción:
 * Define los campos actualizables de un cálculo tributario.
 * NOTA: En la práctica, los cálculos NO se actualizan (se versionan).
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateCalculoTributarioDto extends PartialType(
  CreateCalculoTributarioDto,
) {}