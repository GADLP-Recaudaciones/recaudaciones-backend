import { PartialType } from '@nestjs/swagger';

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { CreateArancelRequisitoDto } from './create-arancel-requisito.dto';

export class UpdateArancelRequisitoDto extends PartialType(
  CreateArancelRequisitoDto,
) {
  @ApiPropertyOptional({
    description: 'Orden de presentación.',
    example: 1,
    minimum: 1,
    maximum: 32767,
  })
  @IsOptional()
  @IsInt({ message: 'El orden debe ser un número entero.' })
  @Min(1, { message: 'El orden mínimo es 1.' })
  @Max(32767, { message: 'El orden máximo es 32767.' })
  orden?: number;
}
