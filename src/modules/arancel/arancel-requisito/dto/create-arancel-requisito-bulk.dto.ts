import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class RequisitoBloqueDto {
  @ApiProperty({
    description: 'Identificador único del requisito.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty({
    message: 'El identificador del requisito es obligatorio.',
  })
  @IsUUID('4', {
    message: 'El identificador del requisito debe ser un UUID válido.',
  })
  requisito_id!: string;
}

export class CreateArancelRequisitoBulkDto {
  @ApiProperty({
    description: 'Detalle del arancel al que se asociarán los requisitos.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty({
    message: 'El identificador del detalle del arancel es obligatorio.',
  })
  @IsUUID('4', {
    message:
      'El identificador del detalle del arancel debe ser un UUID válido.',
  })
  arancel_detalle_id!: string;

  @ApiProperty({
    type: [RequisitoBloqueDto],
    description: 'Lista de requisitos que se asociarán al detalle.',
  })
  @IsArray({
    message: 'Los requisitos deben enviarse en formato de arreglo.',
  })
  @ArrayMinSize(1, {
    message: 'Debe registrar al menos un requisito.',
  })
  @ValidateNested({
    each: true,
    message: 'Cada requisito debe tener una estructura válida.',
  })
  @Type(() => RequisitoBloqueDto)
  requisitos!: RequisitoBloqueDto[];
}
