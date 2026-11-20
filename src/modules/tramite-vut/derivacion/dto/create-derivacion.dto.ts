import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateDerivacionDto {
  @ApiProperty({
    description: 'Identificador UUID del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID()
  tramite_id!: string;

  @ApiProperty({
    description: 'Identificador UUID de la unidad organizacional de destino.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID()
  unidad_organizacional_destino_id!: string;

  @ApiPropertyOptional({
    description: 'Observación inicial de la derivación.',
    example: 'Se remite documentación para su revisión.',
  })
  @IsOptional()
  @IsString()
  observacion?: string;
}
