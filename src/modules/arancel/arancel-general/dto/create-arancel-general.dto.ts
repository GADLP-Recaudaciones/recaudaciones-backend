import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateArancelGeneralDto {
  @ApiProperty({
    description: 'Nombre del arancel general.',
    example: 'ARANCEL DE SERVICIOS ADMINISTRATIVOS',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @IsString({ message: 'El nombre debe ser un texto' })
  @MaxLength(150, {
    message: 'El nombre no debe superar los 150 caracteres',
  })
  nombre!: string;

  @ApiProperty({
    description: 'Código del arancel general.',
    example: 'ARG-001',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El código no puede estar vacío' })
  @IsString({ message: 'El código debe ser un texto' })
  @MaxLength(150, {
    message: 'El código no debe superar los 150 caracteres',
  })
  codigo!: string;

  @ApiPropertyOptional({
    description: 'Descripción general del arancel.',
    example: 'ARANCEL CORRESPONDIENTE A SERVICIOS ADMINISTRATIVOS.',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto' })
  descripcion?: string | null;
}
