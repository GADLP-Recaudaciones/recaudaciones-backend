import { PartialType } from '@nestjs/swagger';
import { CreateRequisitoTransmisionDto } from './create-requisito-transmision.dto';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: update-requisito-transmision.dto.ts
 * Descripción:
 * Define los campos actualizables de un requisito de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateRequisitoTransmisionDto extends PartialType(
  CreateRequisitoTransmisionDto,
) {}