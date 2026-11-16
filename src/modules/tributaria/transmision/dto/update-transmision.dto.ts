import { PartialType } from '@nestjs/swagger';
import { CreateTransmisionDto } from './create-transmision.dto';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: update-transmision.dto.ts
 * Descripción:
 * Define los campos actualizables de una transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateTransmisionDto extends PartialType(CreateTransmisionDto) {}