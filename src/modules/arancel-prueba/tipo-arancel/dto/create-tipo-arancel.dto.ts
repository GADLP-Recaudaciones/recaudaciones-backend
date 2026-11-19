import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateTipoArancelDto {
  @ApiProperty({ example: 'Arancel de Trámites', maxLength: 150 })
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty({ example: 'ADMINISTRATIVO', maxLength: 50 })
  @IsNotEmpty({ message: 'El tipo no puede estar vacío' })
  @IsString()
  @MaxLength(50)
  tipo!: string;

  @ApiProperty({ example: 'TRAMITES', maxLength: 100 })
  @IsNotEmpty({ message: 'El grupo no puede estar vacío' })
  @IsString()
  @MaxLength(100)
  grupo!: string;
}
