import {
  IsDateString,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';

export class QueryReportesDto {
  @IsOptional()
  @IsDateString()
  fecha_desde?: string;

  @IsOptional()
  @IsDateString()
  fecha_hasta?: string;

  @IsOptional()
  @IsDateString()
  fecha_liquidacion_desde?: string;

  @IsOptional()
  @IsDateString()
  fecha_liquidacion_hasta?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  @Matches(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(,[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})*$/i,
  )
  arancel_detalle_ids?: string;

  @IsOptional()
  @IsUUID()
  cuenta_bancaria_id?: string;

  @IsOptional()
  @IsUUID()
  tipo_tramite_id?: string;

  @IsOptional()
  @IsUUID()
  subtipo_tramite_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tipo_bien?: string;

  @IsOptional()
  @IsUUID()
  usuario_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  buscar?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  estado_tramite?: string;

  /**
   * Código del rol con el que el usuario está operando en el frontend.
   * El backend lo valida contra los roles reales del token: si no está
   * entre ellos, se ignora y se cae al comportamiento por defecto.
   */
  @IsOptional()
  @IsString()
  rol_activo?: string;
}
