import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreatePagoDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Ingreso VUT para validar el ciclo de pago. No se almacena como relación en pago.pago.' })
  @IsOptional()
  @IsUUID('4')
  ingreso_tramite_id?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'El trámite debe ser un identificador UUID válido.' })
  tramite_id!: string;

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

  @ApiProperty({
    enum: ['QR', 'TRANSFERENCIA', 'DEPOSITO', 'VENTANILLA', 'OTRO'],
    example: 'TRANSFERENCIA',
  })
  @IsString({ message: 'El tipo de pago debe ser un texto válido.' })
  @IsIn(['QR', 'TRANSFERENCIA', 'DEPOSITO', 'VENTANILLA', 'OTRO'], {
    message: 'El tipo de pago seleccionado no es válido.',
  })
  tipo_pago!: string;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'El número de comprobante debe ser un texto válido.' })
  @MaxLength(80, {
    message: 'El número de comprobante no debe superar los 80 caracteres.',
  })
  nro_comprobante?: string | null;

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @IsString({ message: 'El número de transacción debe ser un texto válido.' })
  @MaxLength(80, {
    message: 'El número de transacción no debe superar los 80 caracteres.',
  })
  nro_transaccion?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'La observación debe ser un texto válido.' })
  observacion?: string | null;
}
