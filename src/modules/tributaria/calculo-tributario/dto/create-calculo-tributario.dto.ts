import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: create-calculo-tributario.dto.ts
 * Descripción:
 * Define los datos y validaciones para registrar un cálculo tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export class CreateCalculoTributarioDto {
  @ApiProperty({
    example: 'EL-UUID-DE-LA-TRANSMISION',
    description: 'UUID de la transmisión',
  })
  @IsUUID('4', { message: 'El transmision_id debe ser un UUID válido' })
  transmision_id!: string;

  @ApiProperty({
    example: '33436856-b530-4a96-867b-4e6d98da51e1',
    description: 'UUID de la alícuota',
  })
  @IsUUID('4', { message: 'El alicuota_id debe ser un UUID válido' })
  alicuota_id!: string;

  @ApiProperty({
    example: '19091325-8cbe-4007-be2a-0b3a11398e5e',
    description: 'UUID del subtipo de trámite',
  })
  @IsUUID('4', { message: 'El subtipo_tramite_id debe ser un UUID válido' })
  subtipo_tramite_id!: string;

  @ApiProperty({
    example: '3e3be107-c71a-4527-afa9-2be495d04154',
    description: 'UUID del usuario que realiza el cálculo',
  })
  @IsUUID('4', { message: 'El usuario_id debe ser un UUID válido' })
  usuario_id!: string;

  @ApiProperty({ example: 'v1.0', maxLength: 50 })
  @IsString({ message: 'La version_formula debe ser un texto' })
  @Matches(/\S/, { message: 'La version_formula no puede estar vacía' })
  @MaxLength(50)
  version_formula!: string;

  @ApiProperty({ example: { base: 'valor_catastral', tasa: 0.015 } })
  @IsObject({ message: 'Los parametros_aplicados deben ser un objeto JSON' })
  parametros_aplicados!: Record<string, unknown>;

  @ApiProperty({ example: '150000.00' })
  @IsString({ message: 'La base_imponible debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La base_imponible debe tener hasta 2 decimales',
  })
  base_imponible!: string;

  @ApiProperty({ example: '0.0150' })
  @IsString({ message: 'La alicuota_aplicada debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,4})?$/, {
    message: 'La alicuota_aplicada debe tener hasta 4 decimales',
  })
  alicuota_aplicada!: string;

  @ApiProperty({ example: '2250.00' })
  @IsString({ message: 'El tributo_omitido debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'El tributo_omitido debe tener hasta 2 decimales',
  })
  tributo_omitido!: string;

  @ApiProperty({ example: '0.0500' })
  @IsString({ message: 'El interes_aplicado debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,4})?$/, {
    message: 'El interes_aplicado debe tener hasta 4 decimales',
  })
  interes_aplicado!: string;

  @ApiProperty({ example: '112.50' })
  @IsString({ message: 'Los intereses deben ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'Los intereses deben tener hasta 2 decimales',
  })
  intereses!: string;

  @ApiProperty({ example: '500.00' })
  @IsString({ message: 'La multa debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La multa debe tener hasta 2 decimales',
  })
  multa!: string;

  @ApiProperty({ example: '0.00' })
  @IsString({ message: 'La exencion debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La exencion debe tener hasta 2 decimales',
  })
  exencion!: string;

  @ApiProperty({ example: '0.00' })
  @IsString({ message: 'El pago_a_cuenta debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'El pago_a_cuenta debe tener hasta 2 decimales',
  })
  pago_a_cuenta!: string;

  @ApiProperty({ example: '2862.50' })
  @IsString({ message: 'La deuda_tributaria debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'La deuda_tributaria debe tener hasta 2 decimales',
  })
  deuda_tributaria!: string;

  @ApiProperty({ example: '2862.50' })
  @IsString({ message: 'El total_pagar debe ser un texto (decimal)' })
  @Matches(/^\d+(\.\d{1,2})?$/, {
    message: 'El total_pagar debe tener hasta 2 decimales',
  })
  total_pagar!: string;

  @ApiProperty({ example: 0 })
  @IsInt({ message: 'Los dias_mora deben ser un número entero' })
  @Min(0, { message: 'Los dias_mora no pueden ser negativos' })
  dias_mora!: number;

  @ApiProperty({ example: '2026-12-31' })
  @IsDateString(
    {},
    { message: 'La fecha_limite_pago debe tener formato AAAA-MM-DD' },
  )
  fecha_limite_pago!: string;

  @ApiProperty({ example: true, default: true })
  @IsOptional()
  @IsBoolean({ message: 'El campo vigente debe ser un booleano' })
  vigente?: boolean;
}