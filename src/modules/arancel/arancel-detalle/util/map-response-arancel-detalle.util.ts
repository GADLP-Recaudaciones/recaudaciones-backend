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
    grupo: detalle.grupo,
    descripcion: detalle.descripcion,
    monto_variable: detalle.monto_variable,
    monto: detalle.monto,
    estado: detalle.estado,
    padre_id: detalle.padre_id,

    padre: detalle.padre
      ? {
          id: detalle.padre.id,
          nro_arancel: detalle.padre.nro_arancel,
          descripcion: detalle.padre.descripcion,
        }
      : null,
    _created_at: detalle._created_at,
    _updated_at: detalle._updated_at,
    _deleted_at: detalle._deleted_at,

    _user_created: detalle._user_created_relacion?.username ?? null,

    _user_update: detalle._user_update_relacion?.username ?? null,

    _user_delete: detalle._user_delete_relacion?.username ?? null,
  };
}
