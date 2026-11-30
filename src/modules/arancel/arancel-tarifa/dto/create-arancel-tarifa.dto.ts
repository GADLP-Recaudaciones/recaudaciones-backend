import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsUUID,
} from 'class-validator';
import { Type } from 'class-transformer';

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
}
