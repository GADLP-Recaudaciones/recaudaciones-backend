/**
 * Módulo: Pagos - Gestión de Recaudaciones
 * Archivo: verificar-pago.dto.ts
 * Descripción:
 * Define los datos para confirmar o rechazar un pago.
 *
 * Desarrollado por: Missael Apaza
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class VerificarPagoDto {
  @ApiProperty({
    description: 'Estado al que se actualizará el pago.',
    example: 'PAGADO',
    enum: ['PAGADO', 'RECHAZADO'],
  })
  @IsString({ message: 'El estado del pago debe ser texto.' })
  @IsIn(['PAGADO', 'RECHAZADO'], {
    message: 'El estado solo puede ser PAGADO o RECHAZADO.',
  })
  estado_pago!: string;

  @ApiPropertyOptional({
    description: 'Observaciones sobre la verificación del pago.',
    example: 'Pago verificado correctamente.',
  })
  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto.' })
  @MaxLength(500, {
    message: 'Las observaciones no deben superar los 500 caracteres.',
  })
  observaciones?: string;
}
