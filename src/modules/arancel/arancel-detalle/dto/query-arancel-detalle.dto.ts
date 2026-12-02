import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryArancelDetalleDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar por identificador del arancel general.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  arancel_general_id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por identificador del detalle del arancel.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por grupo del arancel.',
    example: 'VALORES',
    type: String,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  grupo?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por tipo de relación jerárquica.',
    example: 'SECUNDARIO',
    enum: ['SECUNDARIO', 'OPCIONAL', 'VALORES'],
  })
  @IsOptional()
  @IsString()
  @IsIn(['SECUNDARIO', 'OPCIONAL', 'VALORES'])
  tipo_relacion?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por identificador del arancel padre.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID()
  padre_id?: string;
}
