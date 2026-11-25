import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryArancelDetalleDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar por grupo del arancel.',
    example: 'VALORES',
    type: String,
  })
  @IsOptional()
  @IsString({ message: 'El grupo debe ser una cadena de texto.' })
  @MaxLength(100, {
    message: 'El grupo no puede superar los 100 caracteres.',
  })
  grupo?: string;
}
