import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateArancelDetalleDto {
  @ApiProperty({ example: 'UUID_ARANCEL_GENERAL' })
  @IsNotEmpty({ message: 'El ID del arancel general es obligatorio.' })
  @IsUUID('all', {
    message: 'El ID del arancel general debe ser un UUID válido.',
  })
  arancel_general_id!: string;

  @ApiProperty({ example: 'VALORES', maxLength: 50 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El grupo es obligatorio.' })
  @IsString({ message: 'El grupo debe ser un texto.' })
  @MaxLength(50, { message: 'El grupo no debe superar los 50 caracteres.' })
  grupo!: string;

  @ApiProperty({
    example: 'Certificación de documentos administrativos',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'La descripción es obligatoria.' })
  @IsString({ message: 'La descripción debe ser un texto.' })
  descripcion!: string;

  @ApiPropertyOptional({
    description: 'Código anterior del arancel (histórico).',
    example: 'AR-001',
    maxLength: 50,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString({ message: 'El código anterior debe ser un texto.' })
  @MaxLength(50, {
    message: 'El código anterior no debe superar los 50 caracteres.',
  })
  codigo_anterior?: string | null;
}
