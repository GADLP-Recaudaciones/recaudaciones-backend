import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePagoDto {
  @ApiPropertyOptional({
    description: 'Identificador de la cotización relacionada.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsOptional()
  @IsUUID('4', { message: 'La cotización debe tener un UUID válido.' })
  cotizacion_id?: string;

  @ApiProperty({
    description: 'Tipo o medio de pago utilizado.',
    example: 'TRANSFERENCIA',
    maxLength: 30,
  })
  @IsString({ message: 'El tipo de pago debe ser una cadena de texto.' })
  @MaxLength(30, {
    message: 'El tipo de pago no debe superar los 30 caracteres.',
  })
  tipo!: string;

  @ApiProperty({
    description: 'Importe registrado del pago.',
    example: 250.5,
    minimum: 0.01,
  })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El monto debe ser un número con máximo 2 decimales.' },
  )
  @Min(0.01, { message: 'El monto debe ser mayor a 0.' })
  monto!: number;

  @ApiProperty({
    description: 'Fecha y hora en que se realizó el pago.',
    example: '2026-11-15T10:30:00.000Z',
  })
  @IsDateString(
    {},
    { message: 'La fecha de pago debe tener un formato de fecha válido.' },
  )
  fecha_pago!: string;

  @ApiPropertyOptional({
    description: 'Identificador de la cuenta bancaria de destino.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsOptional()
  @IsUUID('4', { message: 'La cuenta destino debe tener un UUID válido.' })
  cuenta_destino_id?: string;

  @ApiPropertyOptional({
    description: 'Número del comprobante de pago.',
    example: 'COMP-001',
    maxLength: 70,
  })
  @IsOptional()
  @IsString({ message: 'El número de comprobante debe ser texto.' })
  @MaxLength(70, {
    message: 'El comprobante no debe superar los 70 caracteres.',
  })
  nro_comprobante?: string;

  @ApiPropertyOptional({
    description: 'Número de transacción del canal de pago.',
    example: 'TRX-001',
    maxLength: 70,
  })
  @IsOptional()
  @IsString({ message: 'El número de transacción debe ser texto.' })
  @MaxLength(70, {
    message: 'La transacción no debe superar los 70 caracteres.',
  })
  nro_transaccion?: string;

  @ApiPropertyOptional({
    description: 'Referencia informativa del sistema SIGEP.',
    maxLength: 100,
  })
  @IsOptional()
  @IsString({ message: 'La referencia SIGEP debe ser texto.' })
  @MaxLength(100, {
    message: 'La referencia SIGEP no debe superar los 100 caracteres.',
  })
  referencia_sigep?: string;

  @ApiPropertyOptional({
    description: 'Observaciones generales del pago.',
    example: 'Pago correspondiente al anticipo inicial.',
  })
  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto.' })
  observaciones?: string;
}
