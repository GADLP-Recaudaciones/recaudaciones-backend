import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateLiquidacionDetalleDto } from '../../liquidicacion-detalle/dto/create-liquidicacion-detalle.dto';

export class CreateLiquidacionDto {
  @IsUUID('4', { message: 'El trámite debe ser un UUID válido' })
  @IsNotEmpty()
  tramites_id!: string;

  @IsUUID('4', { message: 'El responsable debe ser un UUID válido' })
  @IsNotEmpty()
  usuarios_id!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  forma_pago?: string;

  @IsOptional()
  @IsString()
  glosa?: string;

  @IsOptional()
  @IsString()
  observaciones?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Debe registrar al menos un detalle' })
  @ValidateNested({ each: true })
  @Type(() => CreateLiquidacionDetalleDto)
  detalles!: CreateLiquidacionDetalleDto[];
}
