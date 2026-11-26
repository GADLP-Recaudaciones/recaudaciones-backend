import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsUUID, Min, Max } from 'class-validator';

export class CalcularArancelDto {
  @ApiProperty({
    description: 'Identificador del detalle de arancel',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  @IsUUID('4', {
    message: 'El identificador del arancel debe ser un UUID válido',
  })
  arancel_detalle_id!: string;

  @ApiProperty({
    description: 'Monto del contrato expresado en bolivianos (Bs)',
    example: 8000,
    minimum: 0,
    maximum: 999999999999,
    type: Number,
  })
  @Type(() => Number)
  @IsNumber(
    {
      allowNaN: false,
      allowInfinity: false,
      maxDecimalPlaces: 2,
    },
    {
      message:
        'El monto del contrato debe ser un número válido con máximo 2 decimales',
    },
  )
  @Min(0, {
    message: 'El monto del contrato no puede ser negativo',
  })
  @Max(999999999999, {
    message: 'El monto del contrato excede el límite permitido',
  })
  monto_contrato!: number;
}
