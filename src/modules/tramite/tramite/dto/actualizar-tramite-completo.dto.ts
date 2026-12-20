import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class TitularTramiteDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador de la persona natural debe ser un UUID válido.',
  })
  persona_natural_id?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador de la persona jurídica debe ser un UUID válido.',
  })
  persona_juridica_id?: string | null;
}

export class ActualizarTramiteCompletoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', {
    message: 'El tipo de trámite debe tener un identificador UUID válido.',
  })
  @IsNotEmpty({
    message: 'El tipo de trámite es obligatorio.',
  })
  tipo_tramite_id!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'Arancel general al que pertenece el arancel detalle.',
  })
  @IsUUID('4', {
    message: 'El arancel general debe tener un identificador UUID válido.',
  })
  @IsNotEmpty({
    message: 'El arancel general es obligatorio.',
  })
  arancel_general_id!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'Arancel detalle del ingreso original.',
  })
  @IsUUID('4', {
    message: 'El arancel detalle debe tener un identificador UUID válido.',
  })
  @IsNotEmpty({
    message: 'El arancel detalle es obligatorio.',
  })
  arancel_detalle_id!: string;

  @ApiPropertyOptional({ example: '2026-12-10' })
  @IsOptional()
  @IsDateString(
    {},
    {
      message:
        'La fecha de ingreso debe tener un formato de fecha válido (AAAA-MM-DD).',
    },
  )
  fecha_ingreso?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({
    message: 'Las observaciones deben ser un texto válido.',
  })
  observaciones?: string | null;

  @ApiProperty({ type: TitularTramiteDto })
  @IsNotEmpty({
    message: 'Los datos del titular son obligatorios.',
  })
  @ValidateNested({
    message: 'Los datos del titular no tienen un formato válido.',
  })
  @Type(() => TitularTramiteDto)
  titular!: TitularTramiteDto;

  @ApiProperty({ type: [String], format: 'uuid' })
  @IsArray({
    message: 'Los representantes deben enviarse en una lista.',
  })
  @IsUUID('4', {
    each: true,
    message: 'Cada representante debe contener un identificador UUID válido.',
  })
  representantes!: string[];

  @ApiPropertyOptional({
    type: [String],
    description:
      'IDs de las personas naturales que serán titulares adicionales.',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  titulares_adicionales?: string[];
}
