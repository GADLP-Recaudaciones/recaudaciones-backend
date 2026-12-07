import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateArancelDetalleDto {
  @ApiProperty({ example: 'UUID_ARANCEL_GENERAL' })
  @IsNotEmpty({ message: 'El ID del arancel general es obligatorio.' })
  @IsUUID('all', {
    message: 'El ID del arancel general debe ser un UUID válido.',
  })
  arancel_general_id!: string;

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
}
