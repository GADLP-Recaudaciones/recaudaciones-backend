import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: query-requisito-tributario.dto.ts
 * Descripción:
 * Define los filtros específicos para listar requisitos tributarios.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryRequisitoTributarioDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID del subtipo de trámite' })
  @IsOptional()
  @IsUUID('4')
  subtipo_tramite_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por UUID del requisito del catálogo' })
  @IsOptional()
  @IsUUID('4')
  requisito_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por obligatoriedad' })
  @IsOptional()
  @IsBoolean()
  obligatorio?: boolean;
}