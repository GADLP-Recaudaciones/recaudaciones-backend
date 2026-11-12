import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID, IsNumberString } from 'class-validator';

import { QueryPaginatedDto } from 'src/shared/dto/query-paginated.dto';

export class QueryTramiteDto extends QueryPaginatedDto {
  @ApiPropertyOptional({
    description: 'Gestión o año de registro del trámite.',
    example: '2026',
    type: String,
  })
  @IsOptional()
  @IsNumberString()
  gestion?: string;

  @ApiPropertyOptional({
    description: 'Identificador UUID del tipo de trámite.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  tipo_tramite_id?: string;

  @ApiPropertyOptional({
    description: 'Estado actual del trámite.',
    enum: ['REGISTRADO', 'EN_PROCESO', 'OBSERVADO', 'CONCLUIDO', 'RECHAZADO'],
    example: 'REGISTRADO',
  })
  @IsOptional()
  @IsEnum(['REGISTRADO', 'EN_PROCESO', 'OBSERVADO', 'CONCLUIDO', 'RECHAZADO'])
  estado_tramite?: string;

  @ApiPropertyOptional({
    description: 'Identificador UUID del solicitante natural.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  solicitante_natural_id?: string;

  @ApiPropertyOptional({
    description: 'Identificador UUID del solicitante jurídico.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  solicitante_juridica_id?: string;
}
