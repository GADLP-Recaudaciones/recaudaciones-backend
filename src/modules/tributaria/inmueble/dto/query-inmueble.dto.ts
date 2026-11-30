import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: query-inmueble.dto.ts
 * Descripción:
 * Define los filtros específicos para listar inmuebles.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryInmuebleDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Busca por número exacto de inmueble' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  numero_inmueble?: string;

  @ApiPropertyOptional({ description: 'Filtra por código catastral' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  codigo_catastral?: string;

  @ApiPropertyOptional({ description: 'Filtra por gestión de catastro' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  gestion_catastro?: number;
}
