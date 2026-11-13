import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateDerivacionDto {
  @ApiProperty({
    description: 'Identificador UUID del trámite.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsUUID()
  tramite_id!: string;

  @ApiProperty({
    description: 'Identificador UUID de la dependencia de destino.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    format: 'uuid',
  })
  @IsUUID()
  dependencia_destino_id!: string;

  @ApiPropertyOptional({
    description: 'Observación inicial de la derivación.',
    example: 'Se remite documentación para su revisión.',
  })
  @IsOptional()
  @IsString()
  observacion?: string;
}
