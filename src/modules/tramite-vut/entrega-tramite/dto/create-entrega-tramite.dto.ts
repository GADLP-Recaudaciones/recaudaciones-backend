import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

/**
 * DTO: CreateEntregaDto
 * Descripción:
 * Define los datos necesarios para registrar la entrega
 * de documentos de un expediente.
 *
 * Desarrollado por: Missael Apaza
 */
export class CreateEntregaDto {
  @ApiProperty({
    description: 'Identificador UUID del trámite asociado.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID('4')
  tramite_id!: string;

  @ApiProperty({
    description: 'Nombre completo de la persona que recibe los documentos.',
    example: 'Juan Pérez López',
    maxLength: 250,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(250)
  nombre_receptor!: string;

  @ApiPropertyOptional({
    description: 'Número de documento de identidad del receptor.',
    example: '6789456',
    maxLength: 20,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  ci_receptor?: string | null;

  @ApiProperty({
    description:
      'Indica si la persona que recibe los documentos es el titular del trámite.',
    example: true,
  })
  @IsBoolean()
  es_titular!: boolean;

  @ApiPropertyOptional({
    description: 'Poder o documento de respaldo cuando recibe un tercero.',
    example: 'Poder notarial N° 123/2026',
    maxLength: 100,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  poder_o_respaldo?: string | null;

  @ApiPropertyOptional({
    description: 'Observaciones adicionales sobre la entrega.',
    example: 'Documentación entregada en ventanilla.',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  observacion?: string | null;
}
