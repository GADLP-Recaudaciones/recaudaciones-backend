import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class RequisitoBloqueDto {
  @ApiProperty({
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty()
  @IsUUID('4')
  requisito_id!: string;

  @ApiProperty({
    example: 1,
    minimum: 1,
    maximum: 32767,
  })
  @IsInt()
  @Min(1)
  @Max(32767)
  orden!: number;
}

export class CreateArancelRequisitoBulkDto {
  @ApiProperty({
    description: 'Detalle del arancel al que se asociarán los requisitos.',
    example: '8b461287-8416-412e-84e7-b5c77615ea2a',
  })
  @IsNotEmpty()
  @IsUUID('4')
  arancel_detalle_id!: string;

  @ApiProperty({
    type: [RequisitoBloqueDto],
    description: 'Lista de requisitos que se asociarán al detalle.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => RequisitoBloqueDto)
  requisitos!: RequisitoBloqueDto[];
}
