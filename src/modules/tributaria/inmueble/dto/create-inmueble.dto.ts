import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/** Datos compatibles con tributaria.inmueble. */
export class CreateInmuebleDto {
  @ApiProperty({ example: 'INM-000001', maxLength: 50 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(50)
  numero_inmueble!: string;

  @ApiPropertyOptional({ example: 'CC-001-2026', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  codigo_catastral?: string | null;

  @ApiPropertyOptional({ example: 'FR-001-2026', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  folio_real?: string | null;

  @ApiProperty({ example: 'Av. Principal Nro. 123', maxLength: 250 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(250)
  direccion!: string;

  @ApiPropertyOptional({ example: '120.50' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  superficie_transferida?: string | null;

  @ApiPropertyOptional({ example: 'Sopocachi', maxLength: 150 })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  localidad?: string | null;

  @ApiPropertyOptional({ example: 'Zona Sur', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  zona?: string | null;

  @ApiProperty({ example: '240.50' })
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  superficie_total!: string;

  @ApiPropertyOptional({ example: 'TERRENO', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  tipo_inmueble?: string | null;

  @ApiPropertyOptional({ example: '150000.00' })
  @IsOptional()
  @IsString()
  @Matches(/^\d+(\.\d{1,2})?$/)
  valor_catastral?: string | null;

  @ApiPropertyOptional({ example: 'M2', maxLength: 30, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  unidad_medida?: string | null;

  @ApiProperty({ example: 2026 })
  @IsInt()
  @Min(1900)
  gestion_catastro!: number;
}
