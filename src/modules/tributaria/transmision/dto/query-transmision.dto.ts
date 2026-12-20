import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: query-transmision.dto.ts
 * Descripción:
 * Define los filtros específicos para listar transmisiones.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class QueryTransmisionDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por UUID del trámite' })
  @IsOptional()
  @IsUUID('4')
  tramite_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por UUID del subtipo de trámite' })
  @IsOptional()
  @IsUUID('4')
  subtipo_tramite_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por UUID del tipo de trámite tributario' })
  @IsOptional()
  @IsUUID('4')
  tipo_tramite_id?: string;

  @ApiPropertyOptional({ description: 'Filtra por estado funcional' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  estado_transmision?: string;

  /**
   * Filtra por el tipo de bien asociado a la transmisión.
   * `INMUEBLE` → solo transmisiones con inmueble_id no nulo.
   * `MUEBLE`   → solo transmisiones con mueble_id no nulo.
   */
  @ApiPropertyOptional({ enum: ['INMUEBLE', 'MUEBLE'] })
  @IsOptional()
  @IsIn(['INMUEBLE', 'MUEBLE'])
  tipo_bien?: 'INMUEBLE' | 'MUEBLE';
}