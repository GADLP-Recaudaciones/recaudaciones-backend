import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: create-mueble.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un mueble.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateMuebleDto {
  @ApiProperty({ example: 'VEHICULO', maxLength: 50 })
  @IsString({ message: 'El tipo de bien debe ser un texto' })
  @Matches(/\S/, { message: 'El tipo de bien no puede estar vacío' })
  @MaxLength(50)
  tipo_bien!: string;

  @ApiProperty({ example: 'Toyota Corolla 2020', maxLength: 250 })
  @IsString({ message: 'La descripción debe ser un texto' })
  @Matches(/\S/, { message: 'La descripción no puede estar vacía' })
  @MaxLength(250)
  descripcion!: string;

  @ApiPropertyOptional({ example: 'MAT-001-2026', maxLength: 50 })
  @IsOptional()
  @IsString({ message: 'La matrícula debe ser un texto' })
  @MaxLength(50)
  matricula?: string | null;

  @ApiPropertyOptional({ example: 'Toyota', maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'La marca debe ser un texto' })
  @MaxLength(80)
  marca?: string | null;

  @ApiPropertyOptional({ example: 'Corolla', maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'El modelo debe ser un texto' })
  @MaxLength(80)
  modelo?: string | null;

  @ApiPropertyOptional({ example: 2020 })
  @IsOptional()
  @IsInt({ message: 'El año debe ser un número entero' })
  @Min(1900, { message: 'El año debe ser mayor o igual a 1900' })
  anio?: number | null;

  @ApiPropertyOptional({ example: '1234ABC', maxLength: 20 })
  @IsOptional()
  @IsString({ message: 'La placa debe ser un texto' })
  @MaxLength(20)
  placa?: string | null;

  @ApiPropertyOptional({ example: '150000.00' })
  @IsOptional()
  @IsString({ message: 'El valor debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'El valor debe tener hasta 2 decimales',
  })
  valor?: string | null;

  @ApiPropertyOptional({ example: { color: 'Rojo', puertas: 4 } })
  @IsOptional()
  @IsObject({ message: 'El detalle debe ser un objeto JSON' })
  detalle?: Record<string, unknown> | null;

  @ApiPropertyOptional({ example: '/tributaria/123/adjuntos/placa.png' })
  @IsOptional()
  @IsString({ message: 'La ruta debe ser un texto' })
  ruta?: string | null;

  @ApiPropertyOptional({ example: 'CC-001-2026', maxLength: 50 })
  @IsOptional()
  @IsString({ message: 'El código catastral debe ser un texto' })
  @MaxLength(50)
  codigo_catastral?: string | null;
}