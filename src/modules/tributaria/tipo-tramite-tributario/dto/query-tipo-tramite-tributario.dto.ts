import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: query-tipo-tramite-tributario.dto.ts
 * Descripción:
 * Define los filtros específicos para listar tipos de trámite tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryTipoTramiteTributarioDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por código' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo?: string;

  @ApiPropertyOptional({ description: 'Filtra por ocurrencia' })
  @IsOptional()
  ocurrencia?: boolean;
}