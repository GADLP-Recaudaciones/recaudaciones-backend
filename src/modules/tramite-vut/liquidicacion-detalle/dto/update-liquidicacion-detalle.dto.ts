import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateLiquidacionDetalleDto {
  @IsOptional()
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor a cero' })
  @Max(100000)
  cantidad?: number;

  @IsOptional()
  @IsString()
  @MaxLength(70)
  nro_extracto?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo_certificado?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  codigo_resolucion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  rango_vendidos?: string;

  @IsOptional()
  @IsString()
  descripcion_aplicada?: string;
}
