import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class RecibirDerivacionDto {
  @ApiProperty({
    description: 'Nombre de la persona que recibe la derivación.',
    example: 'Juan Pérez',
    maxLength: 150,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  recibido_por!: string;

  @ApiProperty({
    description: 'Observación correspondiente a la recepción.',
    example: 'Documentación recibida y verificada correctamente.',
    maxLength: 1000,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  observacion!: string;
}
