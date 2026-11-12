import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateRequisitoEntregadoDto {
  @ApiProperty({
    description: 'Identificador del trámite.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsUUID()
  @IsNotEmpty()
  tramite_id!: string;

  @ApiProperty({
    description: 'Identificador del requisito asociado al arancel.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsUUID()
  @IsNotEmpty()
  arancel_requisito_id!: string;

  @ApiPropertyOptional({
    description: 'Observación del requisito entregado.',
    example: 'Documento presentado correctamente.',
  })
  @IsString()
  @IsOptional()
  observacion?: string;
}
