import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: create-requisito-tributario.dto.ts
 * Descripción:
 * Define los datos y validaciones para asignar un requisito a un subtipo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateRequisitoTributarioDto {
  @ApiProperty({
    example: '19091325-8cbe-4007-be2a-0b3a11398e5e',
    description: 'UUID del subtipo de trámite',
  })
  @IsUUID('4', { message: 'El subtipo_tramite_id debe ser un UUID válido' })
  subtipo_tramite_id!: string;

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'UUID del requisito del catálogo',
  })
  @IsUUID('4', { message: 'El requisito_id debe ser un UUID válido' })
  requisito_id!: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean({ message: 'El campo obligatorio debe ser un booleano' })
  obligatorio?: boolean;

  @ApiPropertyOptional({ example: 1, default: 0 })
  @IsOptional()
  @IsInt({ message: 'El orden debe ser un número entero' })
  @Min(0, { message: 'El orden no puede ser negativo' })
  orden?: number;
}