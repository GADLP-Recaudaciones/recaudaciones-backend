import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: create-sujeto-transmision.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un sujeto de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateSujetoTransmisionDto {
  @ApiProperty({
    example: 'EL-UUID-DE-LA-TRANSMISION',
    description: 'UUID de la transmisión',
  })
  @IsUUID('4', { message: 'El transmision_id debe ser un UUID válido' })
  transmision_id!: string;

  @ApiPropertyOptional({
    example: 'c327c529-422c-40d1-af36-393b3603eb10',
    description: 'UUID de la persona natural (si aplica)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El persona_natural_id debe ser un UUID válido' })
  persona_natural_id?: string | null;

  @ApiPropertyOptional({
    example: 'c327c529-422c-40d1-af36-393b3603eb10',
    description: 'UUID de la persona jurídica (si aplica)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El persona_juridica_id debe ser un UUID válido' })
  persona_juridica_id?: string | null;

  @ApiProperty({ example: 'COMPRADOR', maxLength: 15 })
  @IsString({ message: 'El rol debe ser un texto' })
  @Matches(/\S/, { message: 'El rol no puede estar vacío' })
  @MaxLength(15)
  rol!: string;

  @ApiPropertyOptional({ example: 'HERMANO', maxLength: 15 })
  @IsOptional()
  @IsString({ message: 'El parentesco debe ser un texto' })
  @MaxLength(15)
  parentesco?: string | null;

  @ApiProperty({
    example: '0.50000000',
    description: 'Porcentaje de participación (0.5 = 50%)',
  })
  @IsString({ message: 'La participación debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,8})?$/, {
    message: 'La participación debe tener hasta 8 decimales',
  })
  participacion!: string;
}