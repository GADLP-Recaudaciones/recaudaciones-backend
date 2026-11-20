import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * Módulo: Catálogo - UFV
 * Archivo: query-ufv.dto.ts
 * Descripción:
 * Define los parámetros de consulta específicos para los registros UFV,
 * heredando los parámetros generales de paginación.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export class QueryUfvDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    example: '2026-11-20',
    description: 'Filtra por una fecha exacta en formato YYYY-MM-DD.',
  })
  @IsOptional()
  @IsDateString({}, { message: 'La fecha debe tener formato YYYY-MM-DD.' })
  fecha?: string;
}
