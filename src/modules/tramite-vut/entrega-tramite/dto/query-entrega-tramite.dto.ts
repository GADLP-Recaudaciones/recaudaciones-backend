import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

/**
 * DTO: QueryEntregaDto
 * Descripción:
 * Define los filtros para consultar entregas con paginación.
 *
 * Desarrollado por: Missael Apaza
 */
export class QueryEntregaDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar entregas por el identificador del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4')
  tramite_id?: string;
}
