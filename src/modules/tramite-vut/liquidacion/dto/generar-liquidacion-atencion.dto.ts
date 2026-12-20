import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsUUID,
  IsNumber,
  IsOptional,
  Max,
  Min,
  ValidateNested,
  IsString,
  MaxLength,
} from 'class-validator';

export class ConceptoLiquidacionAtencionDto {
  @IsUUID('4')
  arancel_detalle_id!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  cantidad!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  monto_base?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  precio_unitario?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  sub_total?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  codigo_certificado?: string | null;
}

export class GenerarLiquidacionAtencionDto {
  @IsArray()
  @ArrayMinSize(1, {
    message: 'Agregue al menos un concepto a la liquidación.',
  })
  @ValidateNested({ each: true })
  @Type(() => ConceptoLiquidacionAtencionDto)
  conceptos!: ConceptoLiquidacionAtencionDto[];
}
