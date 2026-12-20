import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class UpdateArancelGeneralDto {
  @ApiPropertyOptional({
    description: 'Nombre del arancel general.',
    example: 'ARANCEL DE SERVICIOS ADMINISTRATIVOS',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString({ message: 'El nombre debe ser un texto' })
  @MaxLength(150, {
    message: 'El nombre no debe superar los 150 caracteres',
  })
  nombre?: string;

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

  @ApiPropertyOptional({
    description:
      'Identificador de la unidad ejecutora. Si se cambia, el código del arancel se recalcula automáticamente.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador de unidad ejecutora debe ser un UUID válido',
  })
  unidad_ejecutora_id?: string;
}
