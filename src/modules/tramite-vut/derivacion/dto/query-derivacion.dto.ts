import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryDerivacionDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar derivaciones por identificador del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  tramite_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por unidad organizacional de destino.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  unidad_organizacional_destino_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estado de derivación.',
    example: 'PENDIENTE',
  })
  @IsOptional()
  @IsString()
  estado_derivacion?: string;
}
