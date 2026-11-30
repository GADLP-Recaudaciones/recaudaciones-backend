import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class VerificarPagoDto {
  @ApiProperty({
    description: 'Resultado de la verificación del pago.',
    enum: ['CONFIRMADO', 'RECHAZADO', 'OBSERVADO'],
    example: 'CONFIRMADO',
  })
  @IsString()
  @IsIn(['CONFIRMADO', 'RECHAZADO', 'OBSERVADO'])
  estado_pago!: string;

  @ApiPropertyOptional({
    description: 'Observación o justificación de la verificación.',
    example: 'El comprobante fue verificado correctamente.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion_verificacion?: string;
}
