import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryArancelCalculoDetalleDto extends QueryPaginatedDto {
  @IsOptional()
  @IsUUID()
  arancel_calculo_id?: string;
}
