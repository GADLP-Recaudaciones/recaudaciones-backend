import { PartialType } from '@nestjs/swagger';
import { CreateAlicuotaDto } from './create-alicuota.dto';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: update-alicuota.dto.ts
 * Descripción:
 * Define los campos actualizables de una alícuota.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateAlicuotaDto extends PartialType(CreateAlicuotaDto) {}