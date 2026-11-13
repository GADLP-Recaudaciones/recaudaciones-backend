import { LiquidacionDetalle } from '../entities/liquidicacion-detalle.entity';
import { LiquidacionDetalleResponse } from '../interface/liquidacion-detalle-response.interface';

export function mapearRespuesta(
  detalle: LiquidacionDetalle,
): LiquidacionDetalleResponse {
  return {
    id: detalle.id,

    liquidacion_id: detalle.liquidacion_id,
    liquidacion_nro: detalle.liquidacion?.nro_liquidacion ?? null,

    arancel_det_id: detalle.arancel_det_id,

    tarifa_id: detalle.tarifa_id,

    cantidad: detalle.cantidad,
    precio_unitario: String(detalle.precio_unitario),
    subtotal: String(detalle.subtotal),

    nro_extracto: detalle.nro_extracto ?? null,
    codigo_certificado: detalle.codigo_certificado ?? null,
    codigo_resolucion: detalle.codigo_resolucion ?? null,
    rango_vendidos: detalle.rango_vendidos ?? null,
    descripcion_aplicada: detalle.descripcion_aplicada,

    estado: detalle.estado,

    responsable_creacion: detalle.usuarioCreador?.username ?? null,
    responsable_actualizacion: detalle.usuarioActualizador?.username ?? null,
    responsable_eliminacion: detalle.usuarioEliminador?.username ?? null,

    createdAt: detalle.createdAt.toISOString(),
    updatedAt: detalle.updatedAt.toISOString(),
  };
}
