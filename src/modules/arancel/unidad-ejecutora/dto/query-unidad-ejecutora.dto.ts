import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryUnidadEjecutoraDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Filtra las unidades ejecutoras por unidad organizacional.',
  })
  @IsOptional()
  @IsUUID('4')
  unidad_organizacional_id?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtra las unidades ejecutoras por tipo de arancel.',
  })
  @IsOptional()
  @IsUUID('4')
  tipo_arancel_id?: string;
}