import { PartialType } from '@nestjs/swagger';
import { CreateArancelRequisitoDto } from './create-arancel-requisito.dto';

export class UpdateArancelRequisitoDto extends PartialType(
  CreateArancelRequisitoDto,
) {}
