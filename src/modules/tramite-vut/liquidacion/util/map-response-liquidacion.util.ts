import { Liquidacion } from '../entities/liquidacion.entity';
import { LiquidacionResponse } from '../interface/liquidacion-response.interface';
import { mapearRespuesta as mapearRespuestaDetalle } from '../../liquidicacion-detalle/util/map-response-liquidacion-detalle.util';

export function mapearRespuesta(liquidacion: Liquidacion): LiquidacionResponse {
  return {
    id: liquidacion.id,
    nro_liquidacion: liquidacion.nro_liquidacion,
    fecha_liquidacion: liquidacion.fecha_liquidacion.toISOString(),
    monto_total: String(liquidacion.monto_total),
    forma_pago: liquidacion.forma_pago ?? null,
    glosa: liquidacion.glosa ?? null,
    anulado: liquidacion.anulado,
    motivo_anulacion: liquidacion.motivo_anulacion ?? null,
    observaciones: liquidacion.observaciones ?? null,
    estado: liquidacion.estado,

    tramite_id: liquidacion.tramites_id,
    tramite_nro: liquidacion.tramite?.nro_tramite ?? null,

    responsable: liquidacion.usuario?.username ?? null,
    responsable_creacion: liquidacion.usuarioCreador?.username ?? null,
    responsable_actualizacion:
      liquidacion.usuarioActualizador?.username ?? null,

    detalles: (liquidacion.detalles ?? []).map((d) =>
      mapearRespuestaDetalle(d),
    ),

    createdAt: liquidacion.createdAt.toISOString(),
    updatedAt: liquidacion.updatedAt.toISOString(),
  };
}
