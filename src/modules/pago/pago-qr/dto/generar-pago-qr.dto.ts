import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNumberString,
  IsOptional,
  IsUUID,
} from 'class-validator';

export class GenerarPagoQrDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'El trámite debe ser un identificador UUID válido.' })
  tramite_id!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Ingreso VUT para validar el ciclo de pago. No se almacena como relación en pago.pago.',
  })
  @IsOptional()
  @IsUUID('4')
  ingreso_tramite_id?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', {
    message: 'La cuenta bancaria debe ser un identificador UUID válido.',
  })
  cuenta_bancaria_id!: string;

  @ApiProperty({ example: '125.50' })
  @IsNumberString(
    {},
    { message: 'El monto debe contener únicamente un valor numérico válido.' },
  )
  monto!: string;

  @ApiPropertyOptional({ example: '2026-11-23' })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha debe tener un formato de fecha válido.' },
  )
  fecha?: string;
}