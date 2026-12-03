import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsNotEmpty,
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

  /**
   * Unidad organizacional principal.
   *
   * Se mantiene por compatibilidad con el contrato anterior y con
   * `POST /usuarios` desde consumidores externos. Cuando se envía
   * junto con `unidad_organizacional_ids`, el servicio toma el primer
   * elemento del arreglo como principal.
   *
   * @deprecated Usar `unidad_organizacional_ids`.
   */
  @ApiPropertyOptional({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description:
      'Unidad organizacional principal. Se conserva por compatibilidad.',
    deprecated: true,
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'La unidad organizacional debe ser un UUID válido',
  })
  unidad_organizacional_id?: string;

  /**
   * Unidades organizacionales del usuario (N:N).
   *
   * El primer elemento se persiste en `usuario.unidad_organizacional_id`
   * como unidad principal; el resto se guarda en la tabla puente
   * `usuario_unidad_organizacional`.
   */
  @ApiProperty({
    example: [
      '550e8400-e29b-41d4-a716-446655440000',
      '8b461287-8416-412e-84e7-b5c77615ea2a',
    ],
    description:
      'Unidades organizacionales del usuario. La primera será la principal.',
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