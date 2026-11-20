import { ArancelRequisito } from '../entities/arancel-requisito.entity';
import { ArancelRequisitoResponse } from '../interface/arancel-requisito-response.interface';

export function mapearRespuesta(
  registro: ArancelRequisito,
): ArancelRequisitoResponse {
  return {
    id: registro.id,
    arancel_detalle_id: registro.arancel_detalle_id,
    nro_arancel: registro.arancel_detalle?.nro_arancel ?? '',
    descripcion_arancel: registro.arancel_detalle?.descripcion ?? '',
    requisito_id: registro.requisito_id,
    codigo_requisito: registro.requisito?.codigo ?? '',
    descripcion_requisito: registro.requisito?.descripcion ?? '',
    orden: registro.orden,
    estado: registro.estado,
    _created_at: registro._created_at,
    _updated_at: registro._updated_at,
    _deleted_at: registro._deleted_at,

    _user_created: registro._user_created_relacion?.username ?? null,
    _user_update: registro._user_update_relacion?.username ?? null,
    _user_delete: registro._user_delete_relacion?.username ?? null,
  };
}
