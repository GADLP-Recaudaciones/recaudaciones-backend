import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateArancelDetalleDto {
  @ApiProperty({ example: 'UUID_ARANCEL_GENERAL' })
  @IsNotEmpty({ message: 'El ID del arancel general es obligatorio.' })
  @IsUUID('all', {
    message: 'El ID del arancel general debe ser un UUID válido.',
  })
  arancel_general_id!: string;

  @ApiProperty({ example: 'UUID_UNIDAD_EJECUTORA' })
  @IsNotEmpty({ message: 'El ID de la unidad ejecutora es obligatorio.' })
  @IsUUID('all', {
    message: 'El ID de la unidad ejecutora debe ser un UUID válido.',
  })
  unidad_ejecutora_id!: string;

  @ApiProperty({ example: 'AR-001', maxLength: 50 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El número de arancel es obligatorio.' })
  @IsString({ message: 'El número de arancel debe ser un texto.' })
  @MaxLength(50, {
    message: 'El número de arancel no debe superar los 50 caracteres.',
  })
  nro_arancel!: string;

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

  @ApiProperty({ example: false, default: false })
  @IsBoolean({ message: 'El campo monto_variable debe ser verdadero o falso.' })
  monto_variable!: boolean;

  @ApiPropertyOptional({
    example: 150.5,
    description: 'Monto del arancel cuando es variable.',
  })
  @ValidateIf((dto: CreateArancelDetalleDto) => dto.monto_variable === true)
  @Type(() => Number)
  @IsNotEmpty({
    message: 'El monto es obligatorio cuando el arancel es variable.',
  })
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El monto debe ser un número con máximo 2 decimales.' },
  )
  @Min(0, { message: 'El monto no puede ser un valor negativo.' })
  monto!: number | null;
}
