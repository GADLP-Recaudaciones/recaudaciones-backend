import { PartialType } from '@nestjs/swagger';
import { CreateTipoArancelDto } from './create-tipo-arancel.dto';

export class UpdateTipoArancelDto extends PartialType(CreateTipoArancelDto) {}
