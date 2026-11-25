/**
 * Módulo: Seguridad - Permiso
 * Archivo: create-permiso.dto.ts
 * Descripción:
 * Define los datos necesarios para registrar un permiso.
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreatePermisoDto {
  @ApiProperty({
    description: 'Identificador UUID del módulo al que pertenece el permiso.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @IsNotEmpty({ message: 'El módulo es obligatorio' })
  @IsUUID('4', { message: 'El identificador del módulo no es válido' })
  modulo_id!: string;

  @ApiProperty({
    description: 'Código funcional único del permiso.',
    example: 'USUARIO_CREAR',
  })
  @IsNotEmpty({ message: 'El código no puede estar vacío' })
  @IsString({ message: 'El código debe ser un texto' })
  @MaxLength(100, {
    message: 'El código no debe superar los 100 caracteres',
  })
  codigo!: string;

  @ApiProperty({
    description: 'Descripción funcional del permiso.',
    example: 'Permite registrar nuevos usuarios en el sistema.',
  })
  @IsNotEmpty({ message: 'La descripción no puede estar vacía' })
  @IsString({ message: 'La descripción debe ser un texto' })
  descripcion!: string;
}