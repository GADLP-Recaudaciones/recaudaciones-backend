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
 * Módulo: Tributaria - Adjunto
 * Archivo: create-tributario-adjunto.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un adjunto.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateTributarioAdjuntoDto {
  @ApiPropertyOptional({
    example: 'EL-UUID-DE-LA-TRANSMISION',
    description: 'UUID de la liquidación (compatibilidad con clientes previos)',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El transmision_id debe ser un UUID válido' })
  transmision_id?: string;

  @ApiPropertyOptional({
    description: 'UUID del requisito entregado asociado al archivo',
  })
  @IsOptional()
  @IsUUID('4', { message: 'El requisito_entregado_id debe ser un UUID válido' })
  requisito_entregado_id?: string | null;

  @ApiProperty({ example: 'carnet_identidad.pdf', maxLength: 255 })
  @IsString({ message: 'El nombre_origen debe ser un texto' })
  @Matches(/\S/, { message: 'El nombre_origen no puede estar vacío' })
  @MaxLength(255)
  nombre_origen!: string;

  @ApiProperty({ example: 'carnet_1234567.pdf', maxLength: 255 })
  @IsString({ message: 'El nombre_archivo debe ser un texto' })
  @Matches(/\S/, { message: 'El nombre_archivo no puede estar vacío' })
  @MaxLength(255)
  nombre_archivo!: string;

  @ApiProperty({ example: '/tributaria/123/adjuntos/carnet_1234567.pdf' })
  @IsString({ message: 'La ruta debe ser un texto' })
  @Matches(/\S/, { message: 'La ruta no puede estar vacía' })
  ruta!: string;

  @ApiProperty({ example: 'application/pdf', maxLength: 100 })
  @IsString({ message: 'El mime_type debe ser un texto' })
  @Matches(/\S/, { message: 'El mime_type no puede estar vacío' })
  @MaxLength(100)
  mime_type!: string;

  @ApiPropertyOptional({ example: 102400, description: 'Tamaño en bytes' })
  @IsOptional()
  @IsInt({ message: 'El tamaño debe ser un número entero' })
  @Min(0, { message: 'El tamaño no puede ser negativo' })
  tamanio?: number | null;

  @ApiPropertyOptional({
    example: 'Factura de compraventa de la motocicleta',
    description: 'Descripción opcional del adjunto',
  })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto' })
  descripcion?: string | null;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @IsInt({ message: 'El orden debe ser un número entero' })
  @Min(1, { message: 'El orden debe ser mayor o igual a 1' })
  orden?: number;
}
