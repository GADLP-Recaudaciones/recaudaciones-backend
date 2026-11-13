import { LiquidacionDetalleResponse } from '../../liquidicacion-detalle/interface/liquidacion-detalle-response.interface';

export interface LiquidacionResponse {
  id: string;
  nro_liquidacion: string;
  fecha_liquidacion: string;
  monto_total: string;
  forma_pago: string | null;
  glosa: string | null;
  anulado: boolean;
  motivo_anulacion: string | null;
  observaciones: string | null;
  estado: string;

  tramite_id: string;
  tramite_nro: string | null;

  responsable: string | null;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;

  detalles: LiquidacionDetalleResponse[];

  createdAt: string;
  updatedAt: string;
}

export interface LiquidacionMessageResponse {
  message: string;
}

export interface LiquidacionCreadaResponse extends LiquidacionMessageResponse {
  data: LiquidacionResponse;
}
