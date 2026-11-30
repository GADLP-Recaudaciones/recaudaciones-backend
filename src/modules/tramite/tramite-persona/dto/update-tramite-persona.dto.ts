import { PartialType } from '@nestjs/swagger';
import { CreateTramitePersonaDto } from './create-tramite-persona.dto';

export class UpdateTramitePersonaDto extends PartialType(
  CreateTramitePersonaDto,
) {}