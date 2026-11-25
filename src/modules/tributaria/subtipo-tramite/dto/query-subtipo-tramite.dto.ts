import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: query-subtipo-tramite.dto.ts
 * Descripción:
 * Define los filtros específicos para listar subtipos de trámite.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QuerySubtipoTramiteDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID del tipo de trámite' })
  @IsOptional()
  @IsUUID('4')
  tipo_tramite_id?: string;

}
