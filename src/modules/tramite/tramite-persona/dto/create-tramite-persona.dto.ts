import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateTramitePersonaDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Identificador de la persona natural. Exactamente uno de persona_natural_id o persona_juridica_id debe enviarse.',
  })
  @IsOptional()
  @IsUUID('4')
  persona_natural_id?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Identificador de la persona jurídica. Exactamente uno de persona_natural_id o persona_juridica_id debe enviarse.',
  })
  @IsOptional()
  @IsUUID('4')
  persona_juridica_id?: string | null;

  @ApiPropertyOptional({
    default: false,
    description:
      'true = titular del trámite. Solo se permite un titular activo por trámite.',
  })
  @IsOptional()
  @IsBoolean()
  titular?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observacion?: string | null;
}