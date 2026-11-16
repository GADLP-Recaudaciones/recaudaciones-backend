import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsUUID, Min } from 'class-validator';

export class CreateAplicacionPagoDto {
  @ApiProperty({
    description: 'Identificador del pago al que se aplicará el importe.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsUUID('4', {
    message: 'El ID del pago debe ser un UUID válido.',
  })
  pago_id!: string;

  @ApiPropertyOptional({
    description: 'Identificador de la liquidación de destino.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    nullable: true,
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID de la liquidación debe ser un UUID válido.',
  })
  liquidacion_id?: string | null;

  @ApiPropertyOptional({
    description: 'Identificador del cálculo tributario de destino.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
    nullable: true,
  })
  @IsOptional()
  @IsUUID('4', {
    message: 'El ID del cálculo tributario debe ser un UUID válido.',
  })
  calculo_id?: string | null;

  @ApiProperty({
    description: 'Importe que se aplicará al destino.',
    example: 150.5,
    minimum: 0.01,
  })
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El monto debe ser un número con máximo dos decimales.' },
  )
  @Min(0.01, {
    message: 'El monto debe ser mayor a cero.',
  })
  monto!: number;
}
