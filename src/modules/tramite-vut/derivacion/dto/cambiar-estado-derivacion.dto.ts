import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CambiarEstadoDerivacionDto {
  @ApiProperty({
    description: 'Nuevo estado de la derivación.',
    example: 'OBSERVADO',
  })
  @IsString()
  estado_derivacion!: string;

  @ApiPropertyOptional({
    description: 'Observación relacionada con el cambio de estado.',
    example: 'Se requiere complementar la documentación.',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  observacion?: string;
}
