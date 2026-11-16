import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: create-tipo-tramite-tributario.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un tipo de trámite tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateTipoTramiteTributarioDto {
  @ApiProperty({ example: 'TRANS_INM', maxLength: 30 })
  @IsString({ message: 'El código debe ser un texto' })
  @Matches(/\S/, { message: 'El código no puede estar vacío' })
  @MaxLength(30, { message: 'El código no debe superar los 30 caracteres' })
  codigo!: string;

  @ApiProperty({ example: 'Transmisión de bien inmueble', maxLength: 150 })
  @IsString({ message: 'El nombre debe ser un texto' })
  @Matches(/\S/, { message: 'El nombre no puede estar vacío' })
  @MaxLength(150, { message: 'El nombre no debe superar los 150 caracteres' })
  nombre!: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean({ message: 'La ocurrencia debe ser un booleano' })
  ocurrencia?: boolean;

  @ApiPropertyOptional({ example: 'Trámite para transferencia de inmuebles' })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto' })
  descripcion?: string | null;
}