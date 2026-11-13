import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateLiquidacionDetalleDto {
  @ApiPropertyOptional({
    description: 'Identificador de la liquidación asociada.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID('4')
  liquidacion_id?: string;

  @ApiProperty({
    description: 'Identificador del detalle de arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID('4', {
    message: 'El arancel detalle debe ser un UUID válido',
  })
  @IsNotEmpty()
  arancel_det_id!: string;

  @ApiProperty({
    description: 'Cantidad de unidades del concepto a liquidar.',
    example: 2,
    minimum: 1,
    maximum: 100000,
  })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor a cero' })
  @Max(100000)
  cantidad!: number;

  @ApiPropertyOptional({
    description: 'Número de extracto asociado.',
    example: 'EXT-2026-001',
    maxLength: 70,
  })
  @IsOptional()
  @IsString()
  @MaxLength(70)
  nro_extracto?: string;

  @ApiPropertyOptional({
    description: 'Código del certificado.',
    example: 'CERT-001',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo_certificado?: string;

  @ApiPropertyOptional({
    description: 'Código de la resolución.',
    example: 'RES-2026-001',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo_resolucion?: string;

  @ApiPropertyOptional({
    description: 'Rango de documentos vendidos.',
    example: '001-050',
    maxLength: 80,
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  rango_vendidos?: string;

  @ApiProperty({
    description: 'Descripción del concepto aplicada al momento de liquidar.',
    example: 'Emisión de certificado de funcionamiento.',
  })
  @IsString()
  @IsNotEmpty()
  descripcion_aplicada!: string;
}
