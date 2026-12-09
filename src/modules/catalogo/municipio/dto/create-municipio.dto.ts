import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CoordenadasMunicipioDto } from './coordenadas-municipio.dto';

export class CreateMunicipioDto {
  @ApiProperty({ example: '020101', minLength: 6, maxLength: 6 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'El código debe ser un texto.' })
  @Length(6, 6, { message: 'El código debe tener exactamente 6 dígitos.' })
  @Matches(/^\d{6}$/, { message: 'El código debe contener solo dígitos.' })
  codigo_municipio!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'Seleccione una provincia válida.' })
  provincia_id!: string;

  @ApiProperty({ example: 'LA PAZ', maxLength: 150 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString({ message: 'El nombre debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(150, { message: 'El nombre no debe superar 150 caracteres.' })
  nombre!: string;

  @ApiPropertyOptional({ type: CoordenadasMunicipioDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => CoordenadasMunicipioDto)
  coordenadas?: CoordenadasMunicipioDto | null;
}
