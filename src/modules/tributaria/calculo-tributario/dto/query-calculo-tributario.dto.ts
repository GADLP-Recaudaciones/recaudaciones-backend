import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: query-calculo-tributario.dto.ts
 * Descripción:
 * Define los filtros específicos para listar cálculos tributarios.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryCalculoTributarioDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID de la transmisión' })
  @IsOptional()
  @IsUUID('4')
  transmision_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por UUID de la alícuota' })
  @IsOptional()
  @IsUUID('4')
  alicuota_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por vigente' })
  @IsOptional()
  @IsBoolean()
  vigente?: boolean;
}