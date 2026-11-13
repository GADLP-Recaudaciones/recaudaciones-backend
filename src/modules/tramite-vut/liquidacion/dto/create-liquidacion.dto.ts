import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { CreateLiquidacionDetalleDto } from '../../liquidicacion-detalle/dto/create-liquidicacion-detalle.dto';

export class CreateLiquidacionDto {
  @ApiProperty({
    description: 'Identificador UUID del trámite asociado.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID('4', {
    message: 'El identificador del trámite debe ser un UUID válido.',
  })
  @IsNotEmpty({
    message: 'El trámite es obligatorio.',
  })
  tramites_id!: string;

  @ApiProperty({
    description: 'Identificador UUID del usuario responsable.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID('4', {
    message: 'El responsable debe ser un UUID válido.',
  })
  @IsNotEmpty({
    message: 'El usuario responsable es obligatorio.',
  })
  usuarios_id!: string;

  @ApiPropertyOptional({
    description: 'Forma de pago.',
    example: 'EFECTIVO',
    maxLength: 50,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  forma_pago?: string;

  @ApiPropertyOptional({
    description: 'Glosa o concepto general de la liquidación.',
    example: 'Liquidación por servicios administrativos.',
  })
  @IsOptional()
  @IsString()
  glosa?: string;

  @ApiPropertyOptional({
    description: 'Observaciones adicionales.',
    example: 'Pago correspondiente a la gestión 2026.',
  })
  @IsOptional()
  @IsString()
  observaciones?: string;

  @ApiProperty({
    description: 'Lista de detalles que conforman la liquidación.',
    type: [CreateLiquidacionDetalleDto],
    minItems: 1,
  })
  @IsArray({
    message: 'Los detalles deben enviarse como un arreglo.',
  })
  @ArrayMinSize(1, {
    message: 'La liquidación debe contener al menos un detalle.',
  })
  @ValidateNested({ each: true })
  @Type(() => CreateLiquidacionDetalleDto)
  detalles!: CreateLiquidacionDetalleDto[];
}
