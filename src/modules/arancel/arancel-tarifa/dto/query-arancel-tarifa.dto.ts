import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryArancelTarifaDto extends QueryPaginatedDto {
  @IsOptional()
  @IsUUID()
  arancel_detalle_id?: string;
}
