import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateSucursalDto {
  @ApiProperty({
    example: 'CENTRAL - LA PAZ',
    maxLength: 100,
    description: 'Nombre de la sucursal.',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString({ message: 'El nombre debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(100, {
    message: 'El nombre no debe superar los 100 caracteres.',
  })
  nombre!: string;

  @ApiPropertyOptional({
    example: 'Sucursal principal de la institución.',
    description: 'Descripción de la sucursal.',
  })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto.' })
  descripcion?: string | null;

  @ApiPropertyOptional({
    example: 'Av. Arce #123, La Paz',
    maxLength: 250,
    description: 'Dirección física de la sucursal.',
  })
  @IsOptional()
  @IsString({ message: 'La dirección debe ser un texto.' })
  @MaxLength(250, {
    message: 'La dirección no debe superar los 250 caracteres.',
  })
  direccion?: string | null;
}