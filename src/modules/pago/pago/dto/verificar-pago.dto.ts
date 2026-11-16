import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class VerificarPagoDto {
  @ApiProperty({
    description: 'Resultado de la verificación del pago.',
    enum: ['CONFIRMADO', 'RECHAZADO'],
    example: 'CONFIRMADO',
  })
  @IsString({ message: 'El estado del pago debe ser texto.' })
  @IsIn(['CONFIRMADO', 'RECHAZADO'], {
    message: 'El estado solo puede ser CONFIRMADO o RECHAZADO.',
  })
  estado_pago!: string;

  @ApiPropertyOptional({
    description: 'Observaciones de la verificación.',
    example: 'El comprobante fue verificado correctamente.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto.' })
  @MaxLength(500, {
    message: 'Las observaciones no deben superar los 500 caracteres.',
  })
  observaciones?: string;
}
