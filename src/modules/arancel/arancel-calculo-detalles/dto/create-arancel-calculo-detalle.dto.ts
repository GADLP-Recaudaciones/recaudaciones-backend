import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsUUID, IsNumber, IsOptional, Min, Max } from 'class-validator';

import { Type } from 'class-transformer';

export class CreateArancelCalculoDetalleDto {
  @ApiProperty({
    description: 'UUID de la configuración de cálculo.',
    example: 'a1234567-b123-c123-d123-e12345678901',
  })
  @IsUUID()
  arancel_calculo_id!: string;

  @ApiProperty({
    example: 100,
    description: 'Límite inferior del tramo.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  desde!: number;

  @ApiPropertyOptional({
    example: 1000,
    description: 'Límite superior. NULL indica que no existe límite.',
    nullable: true,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  hasta?: number | null;

  @ApiProperty({
    example: 5.0,
    description: 'Porcentaje base expresado de 0 a 100. Ejemplo: 5 = 5%.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentaje_base!: number;

  @ApiProperty({
    example: 5,
    description: 'Importe base del tramo.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  monto_base!: number;

  @ApiProperty({
    example: 1.5,
    description: 'Porcentaje sobre el excedente. Ejemplo: 1.50 = 1.50%.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  porcentaje_excedente!: number;
}
