import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateUnidadEjecutoraDto {
  @ApiProperty({
    example: 'uuid-tipo-arancel',
    type: String,
  })
  @IsNotEmpty({ message: 'El tipo de arancel es obligatorio' })
  @IsUUID('4', { message: 'El tipo de arancel debe ser un UUID válido' })
  tipo_arancel_id!: string;

  @ApiProperty({
    example: 'uuid-unidad-organizacional',
    type: String,
  })
  @IsNotEmpty({
    message: 'La unidad organizacional es obligatoria',
  })
  @IsUUID('4', {
    message: 'La unidad organizacional debe ser un UUID válido',
  })
  unidad_organizacional_id!: string;

  @ApiProperty({
    example: 'UNIDAD EJECUTORA CENTRAL',
    maxLength: 150,
    type: String,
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
    example: 'UE-001',
    maxLength: 30,
    type: String,
  })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El código no puede estar vacío' })
  @IsString({ message: 'El código debe ser un texto' })
  @MaxLength(30, {
    message: 'El código no debe superar los 30 caracteres',
  })
  codigo!: string;
}
