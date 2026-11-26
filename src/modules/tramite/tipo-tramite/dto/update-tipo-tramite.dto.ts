import { PartialType } from '@nestjs/swagger';
import { CreateTipoTramiteDto } from './create-tipo-tramite.dto';

export class UpdateTipoTramiteDto extends PartialType(CreateTipoTramiteDto) {}
