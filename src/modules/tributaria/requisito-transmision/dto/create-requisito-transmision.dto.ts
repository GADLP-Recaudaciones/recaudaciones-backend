import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: create-requisito-transmision.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un requisito de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateRequisitoTransmisionDto {
  @ApiProperty({
    example: 'EL-UUID-DE-LA-TRANSMISION',
    description: 'UUID de la transmisión',
  })
  @IsUUID('4', { message: 'El transmision_id debe ser un UUID válido' })
  transmision_id!: string;

  @ApiProperty({
    example: '7eb76cc0-b9e0-4fe5-89c8-abadf48c63c3',
    description: 'UUID del requisito tributario',
  })
  @IsUUID('4', { message: 'El requisito_trib_id debe ser un UUID válido' })
  requisito_trib_id!: string;

  @ApiProperty({
    example: '19091325-8cbe-4007-be2a-0b3a11398e5e',
    description: 'UUID del subtipo de trámite',
  })
  @IsUUID('4', { message: 'El subtipo_tramite_id debe ser un UUID válido' })
  subtipo_tramite_id!: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean({ message: 'El campo entregado debe ser un booleano' })
  entregado?: boolean;

  @ApiPropertyOptional({ example: 'Falta la fotocopia del CI.' })
  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser un texto' })
  observaciones?: string | null;

  @ApiPropertyOptional({ example: 'EL-UUID-DEL-VERIFICADOR', nullable: true })
  @IsOptional()
  @IsUUID('4', { message: 'El verificado_por debe ser un UUID válido' })
  verificado_por?: string | null;

  @ApiPropertyOptional({ example: '2026-11-15T10:00:00.000Z', nullable: true })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha_verificacion debe tener un formato válido' },
  )
  fecha_verificacion?: string | null;
}