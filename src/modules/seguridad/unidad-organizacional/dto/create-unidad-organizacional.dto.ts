import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

export class CreateUnidadOrganizacionalDto {
    @ApiProperty({ example: 'DIRECCION-001', maxLength: 30 })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString({ message: 'El código debe ser un texto.' })
  @IsNotEmpty({ message: 'El código es obligatorio.' })
  @MaxLength(30, {
    message: 'El código no debe superar los 30 caracteres.',
  })
  codigo!: string;

  @ApiProperty({
    example: 'Dirección de Recaudaciones',
    maxLength: 200,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString({ message: 'El nombre debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(200, {
    message: 'El nombre no debe superar los 200 caracteres.',
  })
  nombre!: string;

  @ApiProperty({ example: 'DIRECCION', maxLength: 30 })
  @IsString({ message: 'El tipo debe ser un texto.' })
  @IsNotEmpty({ message: 'El tipo es obligatorio.' })
  @MaxLength(30, {
    message: 'El tipo no debe superar los 30 caracteres.',
  })
  tipo!: string;
  
      @ApiProperty({
    example: '2026',
    description: 'Gestión correspondiente a la unidad organizacional.',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'La gestión debe ser un texto.' })
  @IsNotEmpty({ message: 'La gestión es obligatoria.' })
  @Matches(/^\d{4}$/, {
    message: 'La gestión debe ser un año de 4 dígitos.',
  })
  gestion!: string;

  @ApiPropertyOptional({
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    nullable: true,
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador de la unidad superior debe ser un UUID válido.',
  })
  unidad_superior_id?: string | null;
}
