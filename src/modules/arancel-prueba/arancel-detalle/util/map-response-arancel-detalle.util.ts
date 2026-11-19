import { ArancelDetalle } from '../entities/arancel-detalle.entity';
import { ArancelDetalleResponse } from '../interface/arancel-detalle-response.interface';

export function mapearRespuesta(
  detalle: ArancelDetalle,
): ArancelDetalleResponse {
  return {
    id: detalle.id,
    arancel_general_id: detalle.arancel_general_id,
    arancel_general: detalle.arancel_general?.nombre ?? '',
    unidad_ejecutora_id: detalle.unidad_ejecutora_id,
    unidad_ejecutora: detalle.unidad_ejecutora?.nombre ?? '',
    nro_arancel: detalle.nro_arancel,
    descripcion: detalle.descripcion,
    monto_variable: detalle.monto_variable,
    estado: detalle.estado,
    responsable_creacion: detalle.usuario_creador?.username ?? null,
    responsable_actualizacion: detalle.usuario_actualizador?.username ?? null,
  };
}
