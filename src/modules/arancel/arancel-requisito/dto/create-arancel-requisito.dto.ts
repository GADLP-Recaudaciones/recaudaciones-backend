import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateArancelRequisitoDto {
  @ApiProperty({
    description: 'Identificador del detalle del arancel.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty()
  @IsUUID('4')
  arancel_detalle_id!: string;

  @ApiProperty({
    description: 'Identificador del requisito del catálogo.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty()
  @IsUUID('4')
  requisito_id!: string;
}
