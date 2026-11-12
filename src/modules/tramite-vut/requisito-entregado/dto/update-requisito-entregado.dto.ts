import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateRequisitoEntregadoDto } from './create-requisito-entregado.dto';

export class UpdateRequisitoEntregadoDto extends PartialType(
  OmitType(CreateRequisitoEntregadoDto, [
    'tramite_id',
    'arancel_requisito_id',
  ] as const),
) {
  @ApiPropertyOptional({
    description: 'Indica si el requisito fue entregado.',
    example: true,
  })
  @IsBoolean()
  @IsOptional()
  entregado?: boolean;
}
