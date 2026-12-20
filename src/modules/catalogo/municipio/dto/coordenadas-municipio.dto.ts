import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsLatitude, IsLongitude, IsString, Matches } from 'class-validator';

export class CoordenadasMunicipioDto {
  @ApiProperty({ example: -16.5, minimum: -90, maximum: 90 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'La latitud debe ser texto numérico.' })
  @Matches(/^-?\d+(?:\.\d+)?$/, { message: 'La latitud debe ser un decimal válido.' })
  @IsLatitude({ message: 'La latitud debe estar entre -90 y 90.' })
  lat!: string;

  @ApiProperty({ example: -68.15, minimum: -180, maximum: 180 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'La longitud debe ser texto numérico.' })
  @Matches(/^-?\d+(?:\.\d+)?$/, { message: 'La longitud debe ser un decimal válido.' })
  @IsLongitude({ message: 'La longitud debe estar entre -180 y 180.' })
  lng!: string;
}
