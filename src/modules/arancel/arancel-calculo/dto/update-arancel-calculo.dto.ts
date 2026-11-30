import { PartialType } from '@nestjs/swagger';
import { CreateArancelCalculoDto } from './create-arancel-calculo.dto';

export class UpdateArancelCalculoDto extends PartialType(
  CreateArancelCalculoDto,
) {}
