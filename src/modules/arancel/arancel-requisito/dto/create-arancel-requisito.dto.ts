import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateArancelRequisitoDto {
  @ApiProperty({
    description: 'Identificador del detalle del arancel.',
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
    description: 'Identificador del requisito del catálogo.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty({ message: 'El identificador del requisito es obligatorio.' })
  @IsUUID('4', {
    message: 'El identificador del requisito debe ser un UUID válido.',
  })
  requisito_id!: string;
}
