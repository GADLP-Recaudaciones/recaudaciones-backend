import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { GRUPOS_TIPO_TRAMITE, type GrupoTipoTramite } from '../entities/tipo-tramite.entity';

export class CreateTipoTramiteDto {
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
