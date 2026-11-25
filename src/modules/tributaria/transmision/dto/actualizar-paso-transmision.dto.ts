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
] as const;

export class ActualizarPasoTransmisionDto {
  @ApiProperty({ enum: PASOS_ATENCION_TRIBUTARIA })
  @IsIn(PASOS_ATENCION_TRIBUTARIA)
  paso_actual!: (typeof PASOS_ATENCION_TRIBUTARIA)[number];
}
