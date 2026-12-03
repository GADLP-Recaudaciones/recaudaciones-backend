import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryArancelGeneralDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Filtrar por identificador de unidad ejecutora.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador de unidad ejecutora debe ser un UUID válido',
  })
  unidad_ejecutora_id?: string;

  @ApiPropertyOptional({
    description: 'Buscar por nombre del arancel general.',
    example: 'ARANCEL DE SERVICIOS',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nombre?: string;

  @ApiPropertyOptional({
    description: 'Buscar por código del arancel general.',
    example: 'ARG-001',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(150)
  codigo?: string;

  @ApiPropertyOptional({
    description: 'Filtrar por estado del registro.',
    example: 'ACTIVO',
    enum: ['ACTIVO', 'INACTIVO'],
  })
  @IsOptional()
  @IsIn(['ACTIVO', 'INACTIVO'], {
    message: 'El estado debe ser ACTIVO o INACTIVO',
  })
  estado?: string;
}
