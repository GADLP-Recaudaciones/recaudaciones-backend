import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';

import { CreateArancelCalculoDetalleDto } from './create-arancel-calculo-detalle.dto';

export class CreateVariosArancelCalculoDetalleDto {
  @ApiProperty({
    type: [CreateArancelCalculoDetalleDto],
    description: 'Lista de tramos de la configuración.',
    example: [
      {
        arancel_calculo_id: 'a1234567-b123-c123-d123-e12345678901',
        desde: 100,
        hasta: 1000,
        porcentaje_base: 0.05,
        monto_base: 5,
        porcentaje_excedente: 0.04,
        orden: 1,
      },
      {
        arancel_calculo_id: 'a1234567-b123-c123-d123-e12345678901',
        desde: 1001,
        hasta: 5000,
        porcentaje_base: 0.041,
        monto_base: 41,
        porcentaje_excedente: 0.02,
        orden: 2,
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateArancelCalculoDetalleDto)
  detalles!: CreateArancelCalculoDetalleDto[];
}
