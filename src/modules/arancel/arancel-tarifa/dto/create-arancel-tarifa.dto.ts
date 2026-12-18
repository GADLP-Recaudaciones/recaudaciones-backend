import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class CreateArancelTarifaDto {
  @ApiProperty({
    description: 'Identificador del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @IsNotEmpty({ message: 'El detalle de arancel es obligatorio.' })
  @IsUUID('4', {
    message: 'El identificador del detalle de arancel no es válido.',
  })
  arancel_detalle_id!: string;

  @ApiProperty({
    description: 'Fecha de inicio de vigencia.',
    example: '2026-01-01',
  })
  @IsNotEmpty({ message: 'La fecha de inicio de vigencia es obligatoria.' })
  @IsDateString(
    {},
    { message: 'La fecha de inicio de vigencia debe ser una fecha válida.' },
  )
  vigente_desde!: string;

  @ApiPropertyOptional({
    description:
      'Fecha de finalización de vigencia. Nula para vigencia indefinida.',
    example: '2026-12-31',
    nullable: true,
  })
  @IsOptional()
  @IsDateString(
    {},
    {
      message:
        'La fecha de finalización de vigencia debe ser una fecha válida.',
    },
  )
  vigente_hasta?: string | null;

  @ApiProperty({
    description: 'Monto económico de la tarifa.',
    example: 150.5,
    minimum: 0.01,
  })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El monto debe ser un número válido con máximo 2 decimales.' },
  )
  @IsPositive({ message: 'El monto debe ser mayor que cero.' })
  monto!: number;

  @ApiPropertyOptional({
    description: 'Tipo de tarifa: FIJO o PORCENTAJE.',
    example: 'FIJO',
    enum: ['FIJO', 'PORCENTAJE'],
    default: 'FIJO',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString({ message: 'El tipo debe ser un texto.' })
  @IsIn(['FIJO', 'PORCENTAJE'], {
    message: 'El tipo debe ser FIJO o PORCENTAJE.',
  })
  tipo?: string;

  @ApiPropertyOptional({
    description: 'Descripción de la tarifa.',
    example: 'Tarifa base para certificación de documentos.',
    nullable: true,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto.' })
  descripcion?: string | null;

  @ApiPropertyOptional({
    description: 'Tipo de moneda: Bs o $us.',
    example: 'Bs',
    enum: ['Bs', '$us'],
    default: 'Bs',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'El tipo de moneda debe ser un texto.' })
  @MaxLength(10)
  tipo_moneda?: string;
}
