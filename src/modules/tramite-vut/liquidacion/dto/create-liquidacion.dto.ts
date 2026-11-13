import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';

import { Type } from 'class-transformer';
import { CreateLiquidacionDetalleDto } from '../../liquidicacion-detalle/dto/create-liquidicacion-detalle.dto';

export class CreateLiquidacionDto {
  @ApiProperty({
    description: 'Identificador del trámite asociado.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsUUID('4', { message: 'El trámite debe ser un UUID válido' })
  @IsNotEmpty()
  tramites_id!: string;

  @ApiProperty({
    description: 'Identificador del usuario responsable.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsUUID('4', { message: 'El responsable debe ser un UUID válido' })
  @IsNotEmpty()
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
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe registrar al menos un detalle' })
  @ValidateNested({ each: true })
  @Type(() => CreateLiquidacionDetalleDto)
  detalles!: CreateLiquidacionDetalleDto[];
}
