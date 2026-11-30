import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsUUID } from 'class-validator';

export class CreateArancelDetalleRelacionDto {
  @ApiProperty({
    example: 'UUID_ARANCEL_PADRE',
    description: 'Identificador del arancel padre.',
  })
  @IsNotEmpty({ message: 'El identificador del arancel padre es obligatorio.' })
  @IsUUID('all', {
    message: 'El identificador del arancel padre debe ser un UUID válido.',
  })
  padre_id!: string;

  @ApiProperty({
    example: 'UUID_ARANCEL_HIJO',
    description: 'Identificador del arancel hijo.',
  })
  @IsNotEmpty({ message: 'El identificador del arancel hijo es obligatorio.' })
  @IsUUID('all', {
    message: 'El identificador del arancel hijo debe ser un UUID válido.',
  })
  hijo_id!: string;

  @ApiProperty({
    example: 'VALORES',
    description: 'Tipo de relación: SECUNDARIO, OPCIONAL o VALORES.',
    enum: ['SECUNDARIO', 'OPCIONAL', 'VALORES'],
  })
  @IsNotEmpty({ message: 'El tipo de relación es obligatorio.' })
  @IsIn(['SECUNDARIO', 'OPCIONAL', 'VALORES'], {
    message: 'El tipo de relación debe ser SECUNDARIO, OPCIONAL o VALORES.',
  })
  tipo_relacion!: string;
}
