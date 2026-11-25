import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateArancelCalculoDetalleDto } from './create-arancel-calculo-detalle.dto';

export class UpdateArancelCalculoDetalleDto extends PartialType(
  OmitType(CreateArancelCalculoDetalleDto, ['arancel_calculo_id'] as const),
) {}
