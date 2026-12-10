import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryTramiteDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  tipo_tramite_id?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  estado_tramite?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Filtro contextual opcional por usuario.',
  })
  @IsOptional()
  @IsUUID('4')
  usuario_id?: string;

  @ApiPropertyOptional({
    enum: ['ARANCEL', 'TRIBUTARIO'],
    description: 'Filtra trámites por grupo del tipo de trámite.',
  })
  @IsOptional()
  @IsIn(['ARANCEL', 'TRIBUTARIO'])
  grupo?: 'ARANCEL' | 'TRIBUTARIO';
}