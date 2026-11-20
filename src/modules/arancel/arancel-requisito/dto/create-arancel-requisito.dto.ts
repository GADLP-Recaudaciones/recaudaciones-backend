import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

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

  @ApiProperty({
    description: 'Indica si el requisito es obligatorio.',
    example: true,
    default: true,
  })
  @IsBoolean()
  obligado: boolean = true;

  @ApiProperty({
    description: 'Orden de presentación del requisito.',
    example: 1,
    minimum: 1,
    maximum: 32767,
  })
  @IsNotEmpty()
  @IsInt()
  @Min(1)
  @Max(32767)
  orden!: number;
}
