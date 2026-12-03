import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  GRUPOS_TIPO_TRAMITE,
  type GrupoTipoTramite,
} from '../entities/tipo-tramite.entity';

export class CreateTipoTramiteDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Unidad organizacional a la que pertenece el tipo de trámite. Opcional.',
  })
  @IsOptional()
  @IsUUID('4')
  unidad_organizacional_id?: string | null;

  @ApiProperty({ maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty({ enum: GRUPOS_TIPO_TRAMITE })
  @IsIn(GRUPOS_TIPO_TRAMITE)
  grupo!: GrupoTipoTramite;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descripcion?: string | null;
}
