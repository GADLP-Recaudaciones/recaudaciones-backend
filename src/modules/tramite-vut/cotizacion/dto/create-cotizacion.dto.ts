import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CreateCotizacionDetalleDto } from '../../cotizacion-detalle/dto/create-cotizacion-detalle.dto';

export class CreateCotizacionDto {
  @ApiProperty({
    description: 'Identificador UUID del trámite asociado a la cotización.',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  @IsUUID('4', {
    message: 'El identificador del trámite debe ser un UUID válido.',
  })
  @IsNotEmpty({
    message: 'El trámite es obligatorio.',
  })
  tramite_id!: string;

  @ApiPropertyOptional({
    description: 'Fecha hasta la cual será válida la cotización.',
    example: '2026-12-31',
    type: String,
    format: 'date',
    nullable: true,
  })
  @IsOptional()
  @IsDateString(
    {},
    {
      message: 'La fecha de validez debe tener un formato de fecha válido.',
    },
  )
  valida_hasta?: string | null;

  @ApiProperty({
    description: 'Lista de conceptos que conforman la cotización.',
    type: [CreateCotizacionDetalleDto],
    example: [
      {
        arancel_det_id: '550e8400-e29b-41d4-a716-446655440001',
        cantidad: 2,
        precio_unitario: 150.5,
      },
    ],
  })
  @IsArray({
    message: 'Los detalles deben enviarse como un arreglo.',
  })
  @ArrayMinSize(1, {
    message: 'La cotización debe contener al menos un detalle.',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateCotizacionDetalleDto)
  detalles!: CreateCotizacionDetalleDto[];
}
