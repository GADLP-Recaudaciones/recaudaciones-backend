import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

/**
 * Módulo: Seguridad - Usuario
 * Archivo: create-usuario.dto.ts
 *
 * Descripción:
 * Define los datos necesarios para registrar un nuevo usuario.
 *
 * Desarrollado por: Missael Apaza - Fecha: 11/11/2026
 */
export class CreateUsuarioDto {
  /** Nombre de usuario utilizado para identificarlo. */
  @ApiPropertyOptional({ example: 'juan.perez' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  username?: string;

  /** Correo electrónico del usuario. */
  @ApiProperty({ example: 'juan@gmail.com' })
  @IsEmail({}, { message: 'El correo electrónico no tiene un formato válido' })
  @MaxLength(255)
  email!: string;

  /** Número de carnet de identidad. */
  @ApiProperty({ example: '12345678' })
  @IsString()
  @MaxLength(30)
  ci!: string;

  /** Nombres del usuario. */
  @ApiPropertyOptional({ example: 'Juan' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombres?: string;

  /** Apellido paterno del usuario. */
  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  apellidoPaterno?: string;

  /** Apellido materno del usuario. */
  @ApiPropertyOptional({ example: 'López' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  apellidoMaterno?: string | null;

  /** Número de celular del usuario. */
  @ApiPropertyOptional({ example: '"70000000"' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  celular?: string | null;

  /** Sucursal a la que pertenece el usuario (opcional). */
  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Identificador de la sucursal del usuario.',
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'La sucursal debe tener un identificador UUID válido',
  })
  sucursal_id?: string | null;

  /**
   * Ventanilla asignada al usuario dentro de su sucursal.
   * Es texto libre corto (por ejemplo "1", "2", "CAJA-01").
   */
  @ApiPropertyOptional({
    example: '1',
    maxLength: 20,
    description: 'Ventanilla del usuario.',
  })
  @IsOptional()
  @IsString({ message: 'La ventanilla debe ser un texto' })
  @MaxLength(20, {
    message: 'La ventanilla no debe superar los 20 caracteres',
  })
  ventanilla?: string | null;

  /**
   * Unidades organizacionales del usuario (N:N).
   *
   * Todas se persisten en la tabla puente
   * `seguridad.usuario_unidad_organizacional`. No existe unidad
   * principal ni secundaria.
   */
  @ApiProperty({
    example: [
      '550e8400-e29b-41d4-a716-446655440000',
      '8b461287-8416-412e-84e7-b5c77615ea2a',
    ],
    description: 'Unidades organizacionales asignadas al usuario.',
    type: [String],
  })
  @IsArray({ message: 'Las unidades deben enviarse como una lista' })
  @ArrayMinSize(1, {
    message: 'Debe seleccionar al menos una unidad organizacional',
  })
  @ArrayUnique({ message: 'No se permiten unidades duplicadas' })
  @IsUUID('4', {
    each: true,
    message: 'Cada unidad debe tener un identificador UUID válido',
  })
  unidad_organizacional_ids!: string[];
}