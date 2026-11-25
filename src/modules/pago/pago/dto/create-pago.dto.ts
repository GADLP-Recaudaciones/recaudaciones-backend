import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNumberString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreatePagoDto {
  @ApiProperty({ format: 'uuid' }) @IsUUID('4') tramite_id!: string;
  @ApiProperty({ format: 'uuid' }) @IsUUID('4') cuenta_bancaria_id!: string;
  @ApiProperty({ example: '125.50' }) @IsNumberString() monto!: string;
  @ApiPropertyOptional({ example: '2026-11-23' }) @IsOptional() @IsDateString() fecha?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) nro_comprobante?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) nro_transaccion?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() observacion?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) estado?: string;
}
