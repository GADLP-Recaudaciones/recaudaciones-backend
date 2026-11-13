import { ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateLiquidacionDetalleDto {
  @ApiPropertyOptional({
    description: 'Nueva cantidad de unidades del concepto.',
    example: 3,
    minimum: 1,
    maximum: 100000,
  })
  @IsOptional()
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor a cero' })
  @Max(100000)
  cantidad?: number;

  @ApiPropertyOptional({
    description: 'Número de extracto asociado.',
    example: 'EXT-2026-002',
    maxLength: 70,
  })
  @IsOptional()
  @IsString()
  @MaxLength(70)
  nro_extracto?: string;

  @ApiPropertyOptional({
    description: 'Código del certificado.',
    example: 'CERT-002',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo_certificado?: string;

  @ApiPropertyOptional({
    description: 'Código de la resolución.',
    example: 'RES-2026-002',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo_resolucion?: string;

  @ApiPropertyOptional({
    description: 'Rango de documentos vendidos.',
    example: '051-100',
    maxLength: 80,
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  rango_vendidos?: string;

  @ApiPropertyOptional({
    description: 'Descripción actualizada del concepto liquidado.',
    example: 'Emisión de certificado actualizado.',
  })
  @IsOptional()
  @IsString()
  descripcion_aplicada?: string;
}
