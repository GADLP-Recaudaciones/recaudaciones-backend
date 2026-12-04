import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

/**
 * Datos para reasignar la sucursal y ventanilla de un usuario.
 * Es una operación pensada para supervisores.
 */
export class ReasignarVentanillaDto {
  @ApiProperty({
    example: '550e8400-e29b-41d4-a716-446655440000',
    description: 'Nueva sucursal del usuario.',
  })
  @IsUUID('4', {
    message: 'La sucursal debe tener un identificador UUID válido',
  })
  sucursal_id!: string;

  @ApiPropertyOptional({
    example: '2',
    maxLength: 20,
    description: 'Nueva ventanilla del usuario.',
  })
  @IsOptional()
  @IsString({ message: 'La ventanilla debe ser un texto' })
  @MaxLength(20, {
    message: 'La ventanilla no debe superar los 20 caracteres',
  })
  ventanilla?: string | null;
}