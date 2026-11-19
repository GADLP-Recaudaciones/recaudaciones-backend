import { PartialType } from '@nestjs/swagger';
import { CreateUnidadEjecutoraDto } from './create-unidad-ejecutora.dto';

export class UpdateUnidadEjecutoraDto extends PartialType(
  CreateUnidadEjecutoraDto,
) {}
