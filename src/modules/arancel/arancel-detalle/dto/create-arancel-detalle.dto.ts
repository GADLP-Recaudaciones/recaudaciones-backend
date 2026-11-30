import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateArancelDetalleDto {
  @ApiProperty({ example: 'UUID_ARANCEL_GENERAL' })
  @IsNotEmpty()
  @IsUUID()
  arancel_general_id!: string;

  @ApiProperty({ example: 'UUID_UNIDAD_EJECUTORA' })
  @IsNotEmpty()
  @IsUUID()
  unidad_ejecutora_id!: string;

  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Identificador del arancel detalle padre. Puede ser null.',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  padre_id?: string | null;

  @ApiProperty({ example: 'AR-001', maxLength: 50 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  nro_arancel!: string;

  @ApiProperty({ example: 'VALORES', maxLength: 50 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  grupo!: string;

  @ApiProperty({
    example: 'Certificación de documentos administrativos',
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty()
  @IsString()
  descripcion!: string;

  @ApiProperty({ example: false, default: false })
  @IsBoolean()
  monto_variable!: boolean;

  @ApiPropertyOptional({
    example: 150.5,
    description: 'Monto del arancel cuando es variable.',
  })
  @ValidateIf((dto: CreateArancelDetalleDto) => dto.monto_variable === true)
  @Type(() => Number)
  @IsNotEmpty()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  monto!: number | null;
}
