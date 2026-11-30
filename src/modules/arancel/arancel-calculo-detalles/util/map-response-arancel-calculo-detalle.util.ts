import { ArancelCalculoDetalle } from '../entities/arancel-calculo-detalle.entity';

import { ArancelCalculoDetalleResponse } from '../interface/arancel-calculo-detalle-response.interface';

export function mapearRespuestaDetalle(
  detalle: ArancelCalculoDetalle,
): ArancelCalculoDetalleResponse {
  return {
    id: detalle.id,
    arancel_calculo_id: detalle.arancel_calculo_id,

    desde: detalle.desde,
    hasta: detalle.hasta,

    porcentaje_base: detalle.porcentaje_base,
    monto_base: detalle.monto_base,
    porcentaje_excedente: detalle.porcentaje_excedente,

    orden: detalle.orden,
    estado: detalle.estado,

    _created_at: detalle._created_at,
    _updated_at: detalle._updated_at,
    _deleted_at: detalle._deleted_at,

    _user_created: detalle._user_created_relacion?.username ?? null,

    _user_update: detalle._user_update_relacion?.username ?? null,

    _user_delete: detalle._user_delete_relacion?.username ?? null,
  };
}
