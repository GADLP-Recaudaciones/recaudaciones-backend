import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ArchivoAdjuntoDto {
  @ApiProperty({
    example: 'Documento de identidad',
    description: 'Descripción individual del archivo.',
    maxLength: 250,
  })
  @IsNotEmpty({
    message: 'La descripción del archivo es obligatoria.',
  })
  @IsString({
    message: 'La descripción debe ser un texto.',
  })
  @MaxLength(250, {
    message: 'La descripción no debe superar los 250 caracteres.',
  })
  descripcion!: string;
}
