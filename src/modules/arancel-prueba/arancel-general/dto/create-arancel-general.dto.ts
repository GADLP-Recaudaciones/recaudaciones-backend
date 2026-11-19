import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateArancelGeneralDto {
  @ApiProperty({
    description: 'Nombre del arancel general.',
    example: 'Arancel de Servicios Administrativos',
    maxLength: 150,
  })
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @IsString({ message: 'El nombre debe ser un texto' })
  @MaxLength(150, {
    message: 'El nombre no debe superar los 150 caracteres',
  })
  nombre!: string;

  @ApiPropertyOptional({
    description: 'Descripción general del arancel.',
    example: 'Arancel correspondiente a servicios administrativos.',
  })
  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto' })
  descripcion?: string | null;
}
