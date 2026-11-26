import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsUUID,
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  MaxLength,
} from 'class-validator';

export class CreateArancelCalculoDto {
  @ApiProperty({
    description: 'Identificador del detalle del arancel.',
    example: 'a1234567-b123-c123-d123-e12345678901',
  })
  @IsUUID()
  arancel_detalle_id!: string;

  @ApiProperty({
    description: 'Nombre de la configuración del cálculo.',
    example: 'Tabla de protocolización 2026',
    maxLength: 150,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty({
    description: 'Fecha de inicio de vigencia.',
    example: '2026-01-01',
  })
  @IsDateString()
  vigencia_desde!: Date;

  @ApiPropertyOptional({
    description:
      'Fecha de finalización de vigencia. NULL indica vigencia indefinida.',
    example: '2026-12-31',
    nullable: true,
  })
  @IsOptional()
  @IsDateString()
  vigencia_hasta?: Date | null;
}
