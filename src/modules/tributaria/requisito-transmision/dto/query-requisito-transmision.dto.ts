import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: query-requisito-transmision.dto.ts
 * Descripción:
 * Define los filtros específicos para listar requisitos de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryRequisitoTransmisionDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID de la transmisión' })
  @IsOptional()
  @IsUUID('4')
  transmision_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por UUID del requisito tributario' })
  @IsOptional()
  @IsUUID('4')
  requisito_trib_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por entregado' })
  @IsOptional()
  @IsBoolean()
  entregado?: boolean;
}