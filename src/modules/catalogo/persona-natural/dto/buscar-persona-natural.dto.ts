import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class BuscarPersonaNaturalDto {
  @ApiPropertyOptional({ example: 'CI' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  tipo_documento?: string;

  @ApiPropertyOptional({ example: '1234567' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  numero_documento?: string;

  @ApiPropertyOptional({ example: '1A' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  complemento?: string;

  @ApiPropertyOptional({ example: 'LP' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  expedido?: string;

  @ApiPropertyOptional({ example: '1995-08-15' })
  @IsOptional()
  @IsDateString()
  fecha_nacimiento?: string;

  // Búsqueda por nombre y apellidos
  @ApiPropertyOptional({ example: 'Juan' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nombres?: string;

  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  apellido_paterno?: string;

  @ApiPropertyOptional({ example: 'Mamani' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  apellido_materno?: string;
}
