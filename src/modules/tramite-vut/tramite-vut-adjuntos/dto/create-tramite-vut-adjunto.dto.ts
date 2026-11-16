import { ApiProperty } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsUUID,
  ArrayMinSize,
  ArrayMaxSize,
  IsString,
  MaxLength,
} from 'class-validator';

import { Transform } from 'class-transformer';

export class CreateTramiteAdjuntoDto {
  @ApiProperty({
    description: 'Identificador del trámite.',
    example: '20a2dd24-6e93-440c-8904-73df3f3bdfe0',
  })
  @IsNotEmpty()
  @IsUUID('4')
  tramite_id!: string;

  @ApiProperty({
    type: [String],
    description: 'Descripciones correspondientes a cada archivo.',
    example: ['Certificado de nacimiento'],
  })
  @Transform(({ value }: { value: unknown }): unknown => {
    if (value === undefined || value === null) {
      return value;
    }

    if (Array.isArray(value)) {
      return value;
    }

    return [value];
  })
  @IsArray({
    message: 'Las descripciones deben enviarse en un arreglo.',
  })
  @ArrayMinSize(1, {
    message: 'Debe proporcionar al menos una descripción.',
  })
  @ArrayMaxSize(10, {
    message: 'No se permiten más de 10 descripciones.',
  })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(250, { each: true })
  descripciones!: string[];
}
