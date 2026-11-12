import { CotizacionDetalleResponse } from '../../cotizacion-detalle/interface/cotizacion-response-interface';

export interface CotizacionResponse {
  id: string;
  tramite_id: string;
  nro_cotizacion: string;
  fecha_cotizacion: Date;
  monto_cotizado: string;
  valida_hasta: string | null;
  estado: string;
  detalles: CotizacionDetalleResponse[];
  responsable_creacion: string | null;
}

export interface CotizacionMessageResponse {
  message: string;
}
