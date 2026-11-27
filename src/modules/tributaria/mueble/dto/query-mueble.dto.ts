import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: query-mueble.dto.ts
 * Descripción:
 * Define los filtros específicos para listar muebles.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryMuebleDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Busca por número exacto de mueble' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  numero_mueble?: string;

  @ApiPropertyOptional({ description: 'Filtra por tipo de bien' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  tipo_bien?: string;

  @ApiPropertyOptional({ description: 'Filtra por placa' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  placa?: string;

  @ApiPropertyOptional({ description: 'Filtra por año' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  anio?: number;
}
