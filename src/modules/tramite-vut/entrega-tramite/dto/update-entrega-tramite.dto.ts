import { PartialType } from '@nestjs/swagger';
import { CreateEntregaDto } from './create-entrega-tramite.dto';

export class UpdateEntregaTramiteDto extends PartialType(CreateEntregaDto) {}
