import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: create-subtipo-tramite.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un subtipo de trámite.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateSubtipoTramiteDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'UUID del tipo de trámite tributario',
  })
  @IsUUID('4', { message: 'El tipo_tramite_id debe ser un UUID válido' })
  tipo_tramite_id!: string;

  @ApiProperty({ example: 'COMPRAVENTA', maxLength: 50 })
  @IsString({ message: 'El código debe ser un texto' })
  @Matches(/\S/, { message: 'El código no puede estar vacío' })
  @MaxLength(50, { message: 'El código no debe superar los 50 caracteres' })
  codigo!: string;

  @ApiProperty({ example: 'Compraventa', maxLength: 150 })
  @IsString({ message: 'El nombre debe ser un texto' })
  @Matches(/\S/, { message: 'El nombre no puede estar vacío' })
  @MaxLength(150, { message: 'El nombre no debe superar los 150 caracteres' })
  nombre!: string;
}