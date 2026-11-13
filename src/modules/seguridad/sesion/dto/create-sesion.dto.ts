import { IsIP, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Módulo: Seguridad / Sesión
 * Archivo: create-sesion.dto.ts
 * Descripción:
 * Datos técnicos de la conexión. El usuario propietario y el creador se
 * obtienen del JWT en el controlador, nunca del cuerpo.
 */
export class CreateSesionDto {
  @ApiPropertyOptional({
    description: 'Dirección IP del cliente IPv4 o IPv6.',
    example: '192.168.1.100',
  })
  @IsOptional()
  @IsIP(undefined, { message: 'La dirección IP debe ser válida' })
  ipAddress?: string;

  @ApiPropertyOptional({
    description: 'Información del navegador o cliente.',
    example: 'Mozilla/5.0 Chrome/120.0',
  })
  @IsOptional()
  @IsString({ message: 'El user agent debe ser texto' })
  userAgent?: string;
}
