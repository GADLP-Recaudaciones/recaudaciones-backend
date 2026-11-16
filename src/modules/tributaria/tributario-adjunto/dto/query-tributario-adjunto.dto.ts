import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Adjunto
 * Archivo: query-tributario-adjunto.dto.ts
 * Descripción:
 * Define los filtros específicos para listar adjuntos.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryTributarioAdjuntoDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID de la transmisión' })
  @IsOptional()
  @IsUUID('4')
  transmision_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por tipo MIME' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  mime_type?: string;
}