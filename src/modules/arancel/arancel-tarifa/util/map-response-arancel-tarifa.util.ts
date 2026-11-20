import { ArancelTarifa } from '../entities/arancel-tarifa.entity';
import { ArancelTarifaResponse } from '../interface/arancel-tarifa-response.interface';

export function mapearRespuesta(tarifa: ArancelTarifa): ArancelTarifaResponse {
  return {
    id: tarifa.id,
    arancel_detalle_id: tarifa.arancel_detalle_id,

    nro_arancel: tarifa.arancel_detalle?.nro_arancel ?? null,
    descripcion: tarifa.arancel_detalle?.descripcion ?? null,

    arancel_general: tarifa.arancel_detalle?.arancel_general?.nombre ?? null,

    unidad_ejecutora: tarifa.arancel_detalle?.unidad_ejecutora?.nombre ?? null,

    vigente_desde: tarifa.vigente_desde,
    vigente_hasta: tarifa.vigente_hasta,
    monto: String(tarifa.monto),
    estado: tarifa.estado,

    responsable_creacion: tarifa.usuario_creador?.username ?? null,

    responsable_actualizacion: tarifa.usuario_actualizador?.username ?? null,
  };
}
