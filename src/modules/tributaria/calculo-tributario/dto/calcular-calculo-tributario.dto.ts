import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsUUID } from 'class-validator';

export class CalcularCalculoTributarioDto {
  @ApiProperty({ description: 'UUID de la liquidación/transmisión' })
  @IsUUID('4')
  transmision_id!: string;

  @ApiProperty({ description: 'Alícuota vigente seleccionada' })
  @IsUUID('4')
  alicuota_id!: string;

  @ApiProperty({ enum: ['SUCESION', 'ENTRE_VIVOS'] })
  @IsIn(['SUCESION', 'ENTRE_VIVOS'])
  tipo_transmision!: 'SUCESION' | 'ENTRE_VIVOS';
}
