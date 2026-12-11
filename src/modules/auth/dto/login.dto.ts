/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-call */
import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'usuario.demo', description: 'Nombre de usuario' })
  @IsString({ message: 'El nombre de usuario debe ser una cadena de texto' })
  @IsNotEmpty({ message: 'El nombre de usuario no debe estar vacío' })
  username: string | undefined;

  @ApiProperty({
    example: '********',
    format: 'password',
    description:
      'Contraseña LDAP. Puede omitirse únicamente en el modo temporal de desarrollo cuando LDAP no está conectado.',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'La contraseña debe ser una cadena de texto' })
  password?: string;

  @ApiProperty({
    description:
      'Permite el acceso temporal solo por usuario cuando el backend está en modo desarrollo y LDAP no responde.',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  solo_usuario_desarrollo?: boolean;
}
