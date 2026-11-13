import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

/**
 * Módulo: Seguridad - RolModuloPermiso
 * Archivo: create-rol-modulo-permiso.dto.ts
 *
 * Define los datos necesarios para asignar un permiso
 * a un rol dentro de un módulo.
 */
export class CreateRolModuloPermisoDto {
  @ApiProperty({
    description: 'Identificador UUID del rol.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @IsNotEmpty({ message: 'El rol es obligatorio' })
  @IsUUID('4', { message: 'El identificador del rol no es válido' })
  rol_id!: string;

  @ApiProperty({
    description: 'Identificador UUID del módulo.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @IsNotEmpty({ message: 'El módulo es obligatorio' })
  @IsUUID('4', { message: 'El identificador del módulo no es válido' })
  modulo_id!: string;

  @ApiProperty({
    description: 'Identificador UUID del permiso.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @IsNotEmpty({ message: 'El permiso es obligatorio' })
  @IsUUID('4', { message: 'El identificador del permiso no es válido' })
  permiso_id!: string;
}
