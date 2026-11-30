import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

import { CreateArancelCalculoDetalleDto } from './create-arancel-calculo-detalle.dto';

export class CreateVariosArancelCalculoDetalleDto {
  @ApiProperty({
    description: 'UUID de la configuración de cálculo.',
    example: '5b903213-7a84-4871-b79e-b61f0b7986a5',
  })
  @IsUUID()
  @IsNotEmpty()
  arancel_calculo_id!: string;

  @ApiProperty({
    type: [CreateArancelCalculoDetalleDto],
    description: 'Lista de rangos de la configuración de cálculo.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateArancelCalculoDetalleDto)
  detalles!: CreateArancelCalculoDetalleDto[];
}
