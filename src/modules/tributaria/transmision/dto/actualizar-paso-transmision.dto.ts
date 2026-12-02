import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const PASOS_ATENCION_TRIBUTARIA = [
  'SOLICITUD',
  'DOCUMENTOS',
  'PARTICIPANTES',
  'BIEN_SERVICIOS',
  'LIQUIDACION',
  'PAGO',
  'FINALIZACION',
  'FINALIZADO',
] as const;

export class ActualizarPasoTransmisionDto {
  @ApiProperty({ enum: PASOS_ATENCION_TRIBUTARIA, name: 'estado_tramite' })
  @IsIn(PASOS_ATENCION_TRIBUTARIA)
  estado_tramite!: (typeof PASOS_ATENCION_TRIBUTARIA)[number];
}
