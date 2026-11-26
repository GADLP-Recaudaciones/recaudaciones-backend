import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBancoDto {
  @ApiPropertyOptional({
    example: 'BANCO DE DEMOSTRACIÓN',
    maxLength: 100,
    description: 'Nombre del banco.',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MaxLength(100)
  nombre!: string;

  @ApiPropertyOptional({
    example: 'DEMO',
    maxLength: 10,
    description: 'Código bancario referencial.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @MaxLength(10)
  codigo_bc?: string;
}
