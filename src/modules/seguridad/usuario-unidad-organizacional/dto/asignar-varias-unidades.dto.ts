import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, ArrayUnique, IsArray, IsUUID } from 'class-validator';

/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: asignar-varias-unidades.dto.ts
 *
 * Define las unidades organizacionales ADICIONALES que se asignarán
 * a un usuario en una sola operación.
 */
export class AsignarVariasUnidadesDto {
  @ApiProperty({
    description:
      'Lista de identificadores UUID de las unidades organizacionales adicionales a asignar.',
    example: [
      '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
      '9b461287-8416-412e-84e7-b5c77615ea2b',
    ],
    type: [String],
  })
  @IsArray({ message: 'Las unidades deben enviarse como una lista' })
  @ArrayNotEmpty({ message: 'Debe seleccionar al menos una unidad' })
  @ArrayUnique({ message: 'No se permiten unidades duplicadas' })
  @IsUUID('4', {
    each: true,
    message: 'Cada unidad debe tener un identificador UUID válido',
  })
  unidades!: string[];
}