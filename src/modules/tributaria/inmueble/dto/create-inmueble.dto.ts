import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

/** Datos compatibles con tributaria.inmueble. */
export class CreateInmuebleDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Municipio de referencia geográfica.' })
  @IsOptional()
  @IsUUID('4')
  municipio_id?: string | null;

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

  @ApiPropertyOptional({ example: -16.5, minimum: -90, maximum: 90 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 7 })
  @Min(-90)
  @Max(90)
  latitud?: number | null;

  @ApiPropertyOptional({ example: -68.15, minimum: -180, maximum: 180 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 7 })
  @Min(-180)
  @Max(180)
  longitud?: number | null;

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

  @ApiPropertyOptional({
    example: 'URBANO',
    enum: ['URBANO', 'RURAL'],
    nullable: true,
    description: 'Ámbito del inmueble.',
  })
  @IsOptional()
  @IsString()
  @IsIn(['URBANO', 'RURAL'], {
    message: 'El ámbito debe ser URBANO o RURAL.',
  })
  ambito?: string | null;

  @ApiProperty({ example: 2026 })
  @IsInt()
  @Min(1900)
  gestion_catastro!: number;
}
