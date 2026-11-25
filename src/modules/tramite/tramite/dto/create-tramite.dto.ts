import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateTramiteDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  @IsNotEmpty()
  tipo_tramite_id!: string;

  @ApiProperty({ format: 'uuid', description: 'Servicio/arancel detallado elegido para abrir el ingreso VUT.' })
  @IsUUID('4')
  @IsNotEmpty()
  arancel_detalle_id!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  persona_natural_id?: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  persona_juridica_id?: string | null;

  @ApiPropertyOptional({ example: '2026-11-23' })
  @IsOptional()
  @IsDateString()
  fecha_ingreso?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  estado_tramite?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observaciones?: string | null;
}
