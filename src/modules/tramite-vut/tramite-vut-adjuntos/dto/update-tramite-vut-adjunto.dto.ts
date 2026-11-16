import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateTramiteAdjuntoDto {
  @ApiPropertyOptional({
    description: 'Nueva descripción del archivo adjunto.',
    example: 'Documento de identidad actualizado',
    maxLength: 250,
  })
  @IsOptional()
  @IsString({
    message: 'La descripción debe ser un texto.',
  })
  @MaxLength(250, {
    message: 'La descripción no debe superar los 250 caracteres.',
  })
  descripcion?: string;
}
