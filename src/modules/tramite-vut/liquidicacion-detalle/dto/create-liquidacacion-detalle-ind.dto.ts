import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';
import { CreateLiquidacionDetalleDto } from './create-liquidicacion-detalle.dto';

export class CreateLiquidacionDetalleIndividualDto extends CreateLiquidacionDetalleDto {
  @ApiProperty({
    description: 'Identificador UUID de la liquidación.',
    example: '47f7d3be-e28e-46f9-a1b9-b89fb81dc2ee',
    format: 'uuid',
  })
  @IsUUID('4', {
    message: 'La liquidación debe ser un UUID válido.',
  })
  @IsNotEmpty({
    message: 'La liquidación es obligatoria.',
  })
  liquidacion_id!: string;
}
