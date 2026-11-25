import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsNumber, IsOptional, Min, Max, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateArancelCalculoDetalleDto {
  @ApiProperty({
    description: 'UUID de la configuración de cálculo.',
    example: 'a1234567-b123-c123-d123-e12345678901',
  })
  @IsUUID()
  arancel_calculo_id!: string;

  @ApiProperty({ example: 100.0, description: 'Límite inferior del tramo.' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  desde!: number;

  @ApiPropertyOptional({
    example: 1000.0,
    description: 'Límite superior. NULL indica que no existe límite.',
    nullable: true,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  hasta?: number | null;

  @ApiProperty({
    example: 0.05,
    description: 'Porcentaje de la base expresado en decimal. 5% = 0.05.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(1)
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
    example: 0.04,
    description: 'Porcentaje sobre el excedente. 4% = 0.04.',
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(1)
  porcentaje_excedente!: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Orden del tramo.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orden?: number;
}
