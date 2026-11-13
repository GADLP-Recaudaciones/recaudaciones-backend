import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateRequisitoEntregadoDto {
  @ApiProperty({
    description: 'Identificador del trámite.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
  })
  @IsUUID()
  @IsNotEmpty()
  tramite_id!: string;

  @ApiProperty({
    description: 'Identificador del requisito asociado al arancel.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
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
