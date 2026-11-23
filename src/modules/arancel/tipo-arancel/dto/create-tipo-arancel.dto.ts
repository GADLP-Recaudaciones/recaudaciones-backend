import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateTipoArancelDto {
  @ApiProperty({ example: 'ARANCEL DE TRÁMITES', maxLength: 150 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @IsString()
  @MaxLength(150)
  nombre!: string;

  @ApiProperty({ example: 'ADMINISTRATIVO', maxLength: 50 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El tipo no puede estar vacío' })
  @IsString()
  @MaxLength(50)
  tipo!: string;

  @ApiProperty({ example: 'TRAMITES', maxLength: 100 })
  @Transform(({ value }: { value: unknown }): unknown =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty({ message: 'El grupo no puede estar vacío' })
  @IsString()
  @MaxLength(100)
  grupo!: string;
}
