import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsUUID,
  Min,
  Max,
  IsInt,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCotizacionDetalleDto {
  @ApiProperty({
    description: 'Identificador UUID del detalle arancelario.',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  @IsUUID('4', {
    message:
      'El identificador del detalle arancelario debe ser un UUID válido.',
  })
  @IsNotEmpty({
    message: 'El detalle arancelario es obligatorio.',
  })
  arancel_det_id!: string;

  @ApiProperty({
    description: 'Cantidad de unidades del concepto a cotizar.',
    example: 2,
    minimum: 1,
    type: Number,
  })
  @Type(() => Number)
  @IsInt({
    message: 'La cantidad debe ser un número entero.',
  })
  @IsPositive({
    message: 'La cantidad debe ser mayor que cero.',
  })
  cantidad!: number;

  @ApiPropertyOptional({
    description:
      'Precio unitario aplicado. Si se omite, el sistema utilizará el monto vigente de la tarifa.',
    example: 150.5,
    minimum: 0,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message: 'El precio unitario debe tener como máximo 2 decimales.',
    },
  )
  @Min(0, {
    message: 'El precio unitario no puede ser negativo.',
  })
  @Max(999999999999.99, {
    message: 'El precio unitario supera el límite permitido.',
  })
  precio_unitario?: number;
}
