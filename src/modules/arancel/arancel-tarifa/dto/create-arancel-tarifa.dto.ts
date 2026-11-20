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
  @IsNotEmpty()
  @IsUUID()
  arancel_detalle_id!: string;

  @ApiProperty({
    description: 'Fecha de inicio de vigencia.',
    example: '2026-01-01',
  })
  @IsNotEmpty()
  @IsDateString()
  vigente_desde!: string;

  @ApiPropertyOptional({
    description:
      'Fecha de finalización de vigencia. Nula para vigencia indefinida.',
    example: '2026-12-31',
    nullable: true,
  })
  @IsOptional()
  @IsDateString()
  vigente_hasta?: string | null;

  @ApiProperty({
    description: 'Monto económico de la tarifa.',
    example: 150.5,
    minimum: 0.01,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  monto!: number;
}
