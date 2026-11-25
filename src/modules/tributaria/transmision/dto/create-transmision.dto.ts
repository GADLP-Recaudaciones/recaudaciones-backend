import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: create-transmision.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar una transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateTransmisionDto {
  @ApiProperty({
    example: '286cd433-d663-4467-b5d1-f48ba5d91f98',
    description: 'UUID del trámite',
  })
  @IsUUID('4', { message: 'El tramite_id debe ser un UUID válido' })
  tramite_id!: string;

  @ApiProperty({
    example: '19091325-8cbe-4007-be2a-0b3a11398e5e',
    description: 'UUID del subtipo de trámite',
  })
  @IsUUID('4', { message: 'El subtipo_tramite_id debe ser un UUID válido' })
  subtipo_tramite_id!: string;

  @ApiPropertyOptional({
    example: 'c327c529-422c-40d1-af36-393b3603eb10',
    description: 'UUID del inmueble (si aplica)',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUUID('4', { message: 'El inmueble_id debe ser un UUID válido' })
  inmueble_id?: string | null;

  @ApiPropertyOptional({
    example: 'dee8b8ea-7a42-496f-80d5-1b58c39ccad5',
    description: 'UUID del mueble (si aplica)',
  })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsUUID('4', { message: 'El mueble_id debe ser un UUID válido' })
  mueble_id?: string | null;

  @ApiPropertyOptional({ example: '2026-11-16', nullable: true })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha_hecho_generador debe tener formato AAAA-MM-DD' },
  )
  fecha_hecho_generador?: string | null;

  @ApiPropertyOptional({ example: '2026-11-20', nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsDateString(
    {},
    { message: 'La fecha_liquidacion debe tener formato AAAA-MM-DD' },
  )
  fecha_liquidacion?: string | null;

  @ApiPropertyOptional({ example: '120.50', nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'La superficie_trans debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La superficie_trans debe tener hasta 2 decimales',
  })
  superficie_trans?: string | null;

  @ApiPropertyOptional({ example: '150000.00', nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'La base_imponible_doc debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La base_imponible_doc debe tener hasta 2 decimales',
  })
  base_imponible_doc?: string | null;

  @ApiPropertyOptional({ example: '150000.00', nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'La base_imponible_dec debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La base_imponible_dec debe tener hasta 2 decimales',
  })
  base_imponible_dec?: string | null;

  @ApiPropertyOptional({ example: '25000.000000', nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'La ufv_actual debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,6})?$/, {
    message: 'La ufv_actual debe tener hasta 6 decimales',
  })
  ufv_actual?: string | null;

  @ApiPropertyOptional({ example: '25000.000000', nullable: true })
  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsString({ message: 'La ufv_hecho_generador debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,6})?$/, {
    message: 'La ufv_hecho_generador debe tener hasta 6 decimales',
  })
  ufv_hecho_generador?: string | null;

  @ApiProperty({ example: 'REGISTRADA', maxLength: 30 })
  @IsString({ message: 'El estado_transmision debe ser un texto' })
  @Matches(/\S/, { message: 'El estado_transmision no puede estar vacío' })
  @MaxLength(30)
  estado_transmision!: string;

  @ApiPropertyOptional({ example: 'Transmisión registrada correctamente.' })
  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser un texto' })
  observaciones?: string | null;
}
