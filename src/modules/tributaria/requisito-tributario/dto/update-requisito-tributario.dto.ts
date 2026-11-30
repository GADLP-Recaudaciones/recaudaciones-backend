import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: update-requisito-tributario.dto.ts
 * Descripción:
 * Define los campos actualizables de un requisito tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class UpdateRequisitoTributarioDto {
  @ApiPropertyOptional({ description: 'UUID del tipo de trámite TRIBUTARIO' })
  @IsOptional()
  @IsUUID('4')
  tipo_tramite_id?: string;

  @ApiPropertyOptional({ description: 'UUID del requisito del catálogo' })
  @IsOptional()
  @IsUUID('4')
  requisito_id?: string;

  @ApiPropertyOptional({ example: 1, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;
}
