import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  MaxLength,
  IsObject,
  IsIn,
} from 'class-validator';

export class CreateArancelCalculoDto {
  @ApiProperty({
    description: 'Identificador del detalle del arancel.',
    example: 'a1234567-b123-c123-d123-e12345678901',
  })
  @IsUUID('4', {
    message: 'El identificador del detalle de arancel debe ser un UUID válido',
  })
  arancel_detalle_id!: string;

  @ApiProperty({
    description: 'Nombre de la configuración del cálculo.',
    example: 'Tabla de protocolización 2026',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString({ message: 'El nombre debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(150, {
    message: 'El nombre no puede superar los 150 caracteres',
  })
  nombre!: string;

  @ApiProperty({
    description: 'Fecha de inicio de vigencia.',
    example: '2026-01-01',
  })
  @IsDateString({}, { message: 'La fecha de inicio de vigencia no es válida' })
  vigencia_desde!: Date;

  @ApiPropertyOptional({
    description:
      'Fecha de finalización de vigencia. NULL indica vigencia indefinida.',
    example: '2026-12-31',
    nullable: true,
  })
  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha de finalización de vigencia no es válida' },
  )
  vigencia_hasta?: Date | null;

  @ApiProperty({
    description: 'Origen del cálculo.',
    enum: ['SISTEMA', 'USUARIO'],
    example: 'SISTEMA',
  })
  @IsString({ message: 'El origen del cálculo debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El origen del cálculo es obligatorio' })
  @IsIn(['SISTEMA', 'USUARIO'], {
    message: 'El origen del cálculo debe ser SISTEMA o USUARIO',
  })
  origen_calculo!: string;

  @ApiProperty({
    description: 'Tipo de cálculo.',
    example: 'PORCENTAJE',
    maxLength: 50,
  })
  @IsString({ message: 'El tipo de cálculo debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El tipo de cálculo es obligatorio' })
  @MaxLength(50, {
    message: 'El tipo de cálculo no puede superar los 50 caracteres',
  })
  tipo_calculo!: string;

  @ApiProperty({
    description: 'Configuración completa del cálculo en JSON.',
    example: { version: 1, TIPO: 'PORCENTAJE', calculo: { porcentaje: 10 } },
  })
  @IsObject({
    message: 'La configuración del cálculo debe ser un objeto JSON válido',
  })
  configuracion!: Record<string, any>;
}
