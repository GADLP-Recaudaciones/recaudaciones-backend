import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateTipoArancelDto {
  @ApiProperty({ example: 'TA-001', maxLength: 30 })
  @IsNotEmpty({ message: 'El código no puede estar vacío' })
  @IsString({ message: 'El código debe ser un texto' })
  @MaxLength(30, { message: 'El código no debe superar los 30 caracteres' })
  codigo!: string;

  @ApiProperty({ example: 'Arancel de Trámites', maxLength: 150 })
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @IsString({ message: 'El nombre debe ser un texto' })
  @MaxLength(150, { message: 'El nombre no debe superar los 150 caracteres' })
  nombre!: string;

  @ApiProperty({ example: 'ADMINISTRATIVO', maxLength: 50 })
  @IsNotEmpty({ message: 'El tipo no puede estar vacío' })
  @IsString({ message: 'El tipo debe ser un texto' })
  @MaxLength(50, { message: 'El tipo no debe superar los 50 caracteres' })
  tipo!: string;

  @ApiProperty({ example: 'TRAMITES', maxLength: 100 })
  @IsNotEmpty({ message: 'El grupo no puede estar vacío' })
  @IsString({ message: 'El grupo debe ser un texto' })
  @MaxLength(100, { message: 'El grupo no debe superar los 100 caracteres' })
  grupo!: string;
}
