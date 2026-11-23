import { ArancelGeneral } from '../entities/arancel-general.entity';
import { ArancelGeneralResponse } from '../interface/arancel-general-response.interface';

export function mapearRespuesta(
  arancel: ArancelGeneral,
): ArancelGeneralResponse {
  return {
    id: arancel.id,
    nombre: arancel.nombre,
    descripcion: arancel.descripcion ?? null,
    estado: arancel.estado,
    codigo: arancel.codigo,
    _created_at: arancel._created_at,
    _updated_at: arancel._updated_at,
    _deleted_at: arancel._deleted_at,

    _user_created: arancel._user_created_relacion?.username ?? null,
    _user_update: arancel._user_update_relacion?.username ?? null,
    _user_delete: arancel._user_delete_relacion?.username ?? null,
  };
}
