import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { QueryPaginatedDto } from '../../../../shared/dto/query-paginated.dto';

export class QueryUsuarioDto extends QueryPaginatedDto {
  /** Filtra los usuarios por sucursal. */
  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Identificador de la sucursal para filtrar usuarios.',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'La sucursal debe tener un identificador UUID válido',
  })
  sucursal_id?: string;
}