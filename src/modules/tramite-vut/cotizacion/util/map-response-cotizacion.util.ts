import { Cotizacion } from '../entities/cotizacion.entity';
import { CotizacionResponse } from '../interface/cotizacion-response.interface';

export function mapearRespuestaCotizacion(
  cotizacion: Cotizacion,
): CotizacionResponse {
  return {
    id: cotizacion.id,
    tramite_id: cotizacion.id_tramite,
    nro_cotizacion: cotizacion.nro_cotizacion,
    fecha_cotizacion: cotizacion.fecha_cotizacion,
    monto_cotizado: String(cotizacion.monto_cotizado),
    valida_hasta: cotizacion.valida_hasta,
    estado: cotizacion.estado,
    responsable_creacion: cotizacion.usuarioCreador?.username ?? null,
    detalles: (cotizacion.detalles ?? []).map((detalle) => ({
      id: detalle.id,
      arancel_det_id: detalle.arancel_det_id,
      tarifa_id: detalle.tarifa_id,
      descripcion_aplicada: detalle.descripcion_aplicada,
      cantidad: detalle.cantidad,
      precio_unitario: String(detalle.precio_unitario),
      subtotal: String(detalle.subtotal),
    })),
  };
}
