import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryRequisitoEntregadoDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar por identificador del trámite.',
  })
  @IsUUID()
  @IsOptional()
  tramite_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por identificador del requisito.',
  })
  @IsUUID()
  @IsOptional()
  arancel_requisito_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estado de entrega.',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  entregado?: boolean;
}
