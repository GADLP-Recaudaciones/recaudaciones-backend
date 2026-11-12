import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  Matches,
} from 'class-validator';

export class CreateTramiteDto {
  @IsUUID('4', { message: 'El tipo de trámite debe ser un UUID válido' })
  @IsNotEmpty({ message: 'El tipo de trámite es obligatorio' })
  tipo_tramite_id!: string;

  @IsOptional()
  @IsUUID('4', { message: 'El arancel debe ser un UUID válido' })
  arancel_det_id?: string;

  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador del solicitante natural debe ser un UUID válido',
  })
  solicitante_natural_id?: string;

  @IsOptional()
  @IsUUID('4', {
    message:
      'El identificador del solicitante jurídico debe ser un UUID válido',
  })
  solicitante_juridica_id?: string;

  @IsOptional()
  @IsString({ message: 'El CI debe ser una cadena de texto' })
  @MaxLength(30, { message: 'El CI no puede superar los 30 caracteres' })
  @Matches(/^[a-zA-Z0-9-]+$/, {
    message: 'El CI solo puede contener letras, números y guiones',
  })
  cod_ci?: string;

  @IsString({ message: 'El nombre del solicitante debe ser texto' })
  @IsNotEmpty({ message: 'El nombre del solicitante es obligatorio' })
  @MinLength(3, {
    message: 'El nombre del solicitante debe tener al menos 3 caracteres',
  })
  @MaxLength(250, {
    message: 'El nombre del solicitante no puede superar los 250 caracteres',
  })
  @Matches(/\S/, {
    message: 'El nombre del solicitante no puede contener solo espacios',
  })
  nombre_solicitante!: string;

  @IsOptional()
  @IsString({ message: 'La dirección debe ser una cadena de texto' })
  @MaxLength(300, {
    message: 'La dirección no puede superar los 300 caracteres',
  })
  @Matches(/\S/, {
    message: 'La dirección no puede contener solo espacios',
  })
  direccion?: string;

  @IsOptional()
  @IsString({ message: 'El teléfono debe ser una cadena de texto' })
  @MaxLength(30, {
    message: 'El teléfono no puede superar los 30 caracteres',
  })
  @Matches(/^[0-9+()\-\s]+$/, {
    message: 'El teléfono contiene caracteres no permitidos',
  })
  telefono?: string;

  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto' })
  @MaxLength(2000, {
    message: 'Las observaciones no pueden superar los 2000 caracteres',
  })
  observaciones?: string;

  @IsOptional()
  @IsUUID('4', {
    message: 'El trámite padre debe ser un UUID válido',
  })
  tramite_padre_id?: string;
}
