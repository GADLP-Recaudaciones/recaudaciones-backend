import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const ESTADOS_PROGRESO_TRAMITE = [
  'LIQUIDACION',
  'CONCLUIDO',
  'FINALIZADO',
] as const;
export type EstadoProgresoTramite = (typeof ESTADOS_PROGRESO_TRAMITE)[number];

export class ActualizarProgresoTramiteDto {
  @ApiProperty({ enum: ESTADOS_PROGRESO_TRAMITE })
  @IsIn(ESTADOS_PROGRESO_TRAMITE)
  estado_tramite!: EstadoProgresoTramite;
}
