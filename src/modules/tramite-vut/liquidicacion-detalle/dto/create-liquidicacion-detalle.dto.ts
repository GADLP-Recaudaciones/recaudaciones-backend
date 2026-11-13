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
  @IsOptional()
  @IsUUID('4')
  liquidacion_id?: string;

  @IsUUID('4', {
    message: 'El arancel detalle debe ser un UUID válido',
  })
  @IsNotEmpty()
  arancel_det_id!: string;

  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad debe ser mayor a cero' })
  @Max(100000)
  cantidad!: number;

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

  @IsString()
  @IsNotEmpty()
  descripcion_aplicada!: string;
}
