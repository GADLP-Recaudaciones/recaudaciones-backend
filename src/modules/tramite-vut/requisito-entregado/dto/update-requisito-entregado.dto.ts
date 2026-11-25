import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export const ESTADOS_REVISION_REQUISITO = [
  'PENDIENTE',
  'OBSERVADO',
  'VERIFICADO',
] as const;

export class UpdateRequisitoEntregadoDto {
  @ApiPropertyOptional({ enum: ESTADOS_REVISION_REQUISITO })
  @IsOptional()
  @IsIn(ESTADOS_REVISION_REQUISITO)
  estado_revision?: (typeof ESTADOS_REVISION_REQUISITO)[number];

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacion?: string | null;
}
