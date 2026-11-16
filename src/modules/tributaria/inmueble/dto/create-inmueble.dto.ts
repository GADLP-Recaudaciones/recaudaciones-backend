import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: create-inmueble.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un inmueble.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateInmuebleDto {
  @ApiProperty({
    example: '19091325-8cbe-4007-be2a-0b3a11398e5e',
    description: 'UUID del subtipo de trámite',
  })
  @IsUUID('4', { message: 'El subtipo_tramite_id debe ser un UUID válido' })
  subtipo_tramite_id!: string;

  @ApiPropertyOptional({ example: 'CC-001-2026', maxLength: 50 })
  @IsOptional()
  @IsString({ message: 'El código catastral debe ser un texto' })
  @MaxLength(50)
  codigo_catastral?: string | null;

  @ApiPropertyOptional({ example: 'FR-001-2026', maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'El folio real debe ser un texto' })
  @MaxLength(80)
  folio_real?: string | null;

  @ApiProperty({ example: 'Av. Principal Nro. 123', maxLength: 250 })
  @IsString({ message: 'La dirección debe ser un texto' })
  @Matches(/\S/, { message: 'La dirección no puede estar vacía' })
  @MaxLength(250)
  direccion!: string;

  @ApiPropertyOptional({ example: 'Sopocachi', maxLength: 150 })
  @IsOptional()
  @IsString({ message: 'La localidad debe ser un texto' })
  @MaxLength(150)
  localidad?: string | null;

  @ApiProperty({ example: 'URBANO', maxLength: 10 })
  @IsString({ message: 'El campo urbano_rural debe ser un texto' })
  @Matches(/\S/, { message: 'El campo urbano_rural no puede estar vacío' })
  @MaxLength(10)
  urbano_rural!: string;

  @ApiProperty({ example: '120.50' })
  @IsString({ message: 'La superficie total debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La superficie total debe tener hasta 2 decimales',
  })
  superficie_total!: string;

  @ApiPropertyOptional({ example: 'CASA', maxLength: 50 })
  @IsOptional()
  @IsString({ message: 'El tipo de vivienda debe ser un texto' })
  @MaxLength(50)
  tipo_vivienda?: string | null;

  @ApiPropertyOptional({ example: '150000.00' })
  @IsOptional()
  @IsString({ message: 'El valor catastral debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'El valor catastral debe tener hasta 2 decimales',
  })
  valor_catastral?: string | null;

  @ApiProperty({ example: 2026 })
  @IsInt({ message: 'La gestión debe ser un número entero' })
  @Min(1900, { message: 'La gestión debe ser mayor o igual a 1900' })
  gestion!: number;
}