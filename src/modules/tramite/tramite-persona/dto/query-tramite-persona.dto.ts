import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { Transform } from 'class-transformer';
import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryTramitePersonaDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar por titular (true) o no titular (false).',
  })
  @IsOptional()
  @Transform(({ value }) =>
    value === undefined || value === null || value === ''
      ? undefined
      : value === true || value === 'true'
        ? true
        : value === false || value === 'false'
          ? false
          : value,
  )
  @IsBoolean()
  titular?: boolean;

  @ApiPropertyOptional({
    enum: ['NATURAL', 'JURIDICA', 'TODAS'],
    description: 'Filtrar por tipo de persona vinculada.',
  })
  @IsOptional()
  @IsIn(['NATURAL', 'JURIDICA', 'TODAS'])
  tipo_persona?: 'NATURAL' | 'JURIDICA' | 'TODAS';

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  persona_natural_id?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  persona_juridica_id?: string;
}