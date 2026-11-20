import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateArancelDetalleDto {
  @ApiProperty({ example: 'UUID_ARANCEL_GENERAL' })
  @IsNotEmpty()
  @IsUUID()
  arancel_general_id!: string;

  @ApiProperty({ example: 'UUID_UNIDAD_EJECUTORA' })
  @IsNotEmpty()
  @IsUUID()
  unidad_ejecutora_id!: string;

  @ApiProperty({ example: 'AR-001', maxLength: 50 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  nro_arancel!: string;

  @ApiProperty({ example: 'VALORES', maxLength: 50 })
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  grupo!: string;

  @ApiProperty({
    example: 'Certificación de documentos administrativos',
  })
  @IsNotEmpty()
  @IsString()
  descripcion!: string;

  @ApiProperty({ example: false, default: false })
  @IsBoolean()
  monto_variable!: boolean;
}
