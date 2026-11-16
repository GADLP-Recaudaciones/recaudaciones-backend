import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: query-sujeto-transmision.dto.ts
 * Descripción:
 * Define los filtros específicos para listar sujetos de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QuerySujetoTransmisionDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID de la transmisión' })
  @IsOptional()
  @IsUUID('4')
  transmision_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por rol (COMPRADOR, VENDEDOR, etc.)' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  rol?: string;
}