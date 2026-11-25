import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class ConceptoLiquidacionAtencionDto {
  @IsUUID('4')
  arancel_detalle_id!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  cantidad!: number;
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
