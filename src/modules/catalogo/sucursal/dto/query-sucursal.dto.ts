import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QuerySucursalDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    example: 'CENTRAL',
    description: 'Filtra las sucursales por nombre',
  })
  @IsOptional()
  @IsString({ message: 'El nombre debe tener caracteres' })
  nombre?: string;
}