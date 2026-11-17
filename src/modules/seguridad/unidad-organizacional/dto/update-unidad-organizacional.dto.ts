import { PartialType } from '@nestjs/swagger';
import { CreateUnidadOrganizacionalDto } from './create-unidad-organizacional.dto';

export class UpdateUnidadOrganizacionalDto extends PartialType(
  CreateUnidadOrganizacionalDto,
) {}
