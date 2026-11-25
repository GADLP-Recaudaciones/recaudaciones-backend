import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

export class IniciarAtencionTributariaDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  tipo_tramite_id!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  subtipo_tramite_id!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  persona_natural_id?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  persona_juridica_id?: string | null;

  @ApiPropertyOptional({ example: '2026-11-25' })
  @IsOptional()
  @IsDateString()
  fecha_ingreso?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observaciones?: string | null;
}
