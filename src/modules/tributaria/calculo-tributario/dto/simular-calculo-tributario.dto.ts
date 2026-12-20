import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsUUID,
  Min,
} from 'class-validator';

export class SimularCalculoTributarioDto {
  @ApiProperty({ description: 'Tipo de trámite tributario seleccionado' })
  @IsUUID('4')
  tipo_tramite_id!: string;

  @ApiProperty({ description: 'Alícuota vigente seleccionada' })
  @IsUUID('4')
  alicuota_id!: string;

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  fecha_hecho_generador!: string;

  @ApiProperty({ example: '2026-12-04' })
  @IsDateString()
  fecha_liquidacion!: string;

  @ApiProperty({ example: 90, description: 'Plazo abierto en días calendario.' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  plazo_dias!: number;

  @ApiProperty({ example: 1000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  base_imponible_declarada!: number;

  @ApiProperty({ example: 1000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  base_imponible_documental!: number;

  @ApiProperty({ enum: ['SUCESION', 'ENTRE_VIVOS'] })
  @IsIn(['SUCESION', 'ENTRE_VIVOS'])
  tipo_transmision!: 'SUCESION' | 'ENTRE_VIVOS';

  @ApiProperty({ enum: ['NATURAL', 'JURIDICA'], default: 'NATURAL' })
  @IsIn(['NATURAL', 'JURIDICA'])
  tipo_contribuyente!: 'NATURAL' | 'JURIDICA';
}
