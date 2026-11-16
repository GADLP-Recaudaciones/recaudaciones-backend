import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: query-alicuota.dto.ts
 * Descripción:
 * Define los filtros específicos para listar alícuotas.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryAlicuotaDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID del subtipo de trámite' })
  @IsOptional()
  @IsUUID('4')
  subtipo_tramite_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por parentesco' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  parentesco?: string;
}