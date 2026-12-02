import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CrearNuevaLiquidacionVutDto {
  @ApiProperty({ description: 'Arancel secundario u opcional del servicio original.' })
  @IsUUID()
  arancel_detalle_id!: string;
}
