import { ArancelTarifa } from '../entities/arancel-tarifa.entity';
import { ArancelTarifaResponse } from '../interface/arancel-tarifa-response.interface';

export function mapearRespuesta(tarifa: ArancelTarifa): ArancelTarifaResponse {
  return {
    id: tarifa.id,
    arancel_detalle_id: tarifa.arancel_detalle_id,

    nro_arancel: tarifa.arancel_detalle?.nro_arancel ?? null,
    descripcion_detalle: tarifa.arancel_detalle?.descripcion ?? null,

    vigente_desde: tarifa.vigente_desde,
    vigente_hasta: tarifa.vigente_hasta,
    monto: String(tarifa.monto),
    tipo: tarifa.tipo,
    descripcion: tarifa.descripcion ?? null,
    tipo_moneda: tarifa.tipo_moneda,
    estado: tarifa.estado,

    _created_at: tarifa._created_at,
    _updated_at: tarifa._updated_at,
    _deleted_at: tarifa._deleted_at,

    _user_created: tarifa._user_created_relacion?.username ?? null,
    _user_update: tarifa._user_update_relacion?.username ?? null,
    _user_delete: tarifa._user_delete_relacion?.username ?? null,
  };
}
