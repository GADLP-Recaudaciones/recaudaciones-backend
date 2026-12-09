import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryMunicipioDto extends QueryPaginatedDto {
  @ApiPropertyOptional({ description: 'Filtra por provincia.' })
  @IsOptional()
  @IsUUID('4')
  provincia_id?: string;
}
