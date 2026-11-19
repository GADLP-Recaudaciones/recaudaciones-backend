import { PartialType } from '@nestjs/swagger';
import { CreateArancelTarifaDto } from './create-arancel-tarifa.dto';

export class UpdateArancelTarifaDto extends PartialType(CreateArancelTarifaDto) {}
