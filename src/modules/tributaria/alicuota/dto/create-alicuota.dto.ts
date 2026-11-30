import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: create-alicuota.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar una alícuota.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateAlicuotaDto {
  @ApiProperty({
    example: '19091325-8cbe-4007-be2a-0b3a11398e5e',
    description: 'UUID del tipo de trámite del grupo TRIBUTARIO',
  })
  @IsUUID('4', { message: 'El tipo_tramite_id debe ser un UUID válido' })
  tipo_tramite_id!: string;

  @ApiProperty({ example: 'HERMANO', maxLength: 50 })
  @IsString({ message: 'El parentesco debe ser un texto' })
  @Matches(/\S/, { message: 'El parentesco no puede estar vacío' })
  @MaxLength(50, { message: 'El parentesco no debe superar los 50 caracteres' })
  parentesco!: string;

  @ApiProperty({
    example: '1.5',
    description: 'Porcentaje de la alícuota almacenado directamente (1.5 = 1.5%)',
  })
  @IsString({ message: 'El porcentaje debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,4})?$/, {
    message: 'El porcentaje debe tener hasta 4 decimales',
  })
  porcentaje!: string;

  @ApiProperty({ example: '2026-01-01' })
  @IsDateString(
    {},
    { message: 'La fecha vigente_desde debe tener formato AAAA-MM-DD' },
  )
  vigente_desde!: string;

  @ApiPropertyOptional({ example: '2026-12-31', nullable: true })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha vigente_hasta debe tener formato AAAA-MM-DD' },
  )
  vigente_hasta?: string | null;
}
