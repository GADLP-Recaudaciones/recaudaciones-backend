import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryDerivacionDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar derivaciones por identificador del trámite.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  tramite_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por dependencia de destino.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  dependencia_destino_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estado de derivación.',
    example: 'PENDIENTE',
  })
  @IsOptional()
  @IsString()
  estado_derivacion?: string;
}
