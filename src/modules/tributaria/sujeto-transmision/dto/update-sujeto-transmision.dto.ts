import { PartialType } from '@nestjs/swagger';
import { CreateSujetoTransmisionDto } from './create-sujeto-transmision.dto';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: update-sujeto-transmision.dto.ts
 * Descripción:
 * Define los campos actualizables de un sujeto de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateSujetoTransmisionDto extends PartialType(
  CreateSujetoTransmisionDto,
) {}