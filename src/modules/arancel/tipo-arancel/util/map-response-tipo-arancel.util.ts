import { TipoArancel } from '../entities/tipo-arancel.entity';
import { TipoArancelResponse } from '../interfaces/tipo-arancel-response.interface';

export function mapearRespuesta(tipoArancel: TipoArancel): TipoArancelResponse {
  return {
    id: tipoArancel.id,
    codigo: tipoArancel.codigo,
    nombre: tipoArancel.nombre,
    tipo: tipoArancel.tipo,
    grupo: tipoArancel.grupo,
    estado: tipoArancel.estado,

    _created_at: tipoArancel._created_at,
    _updated_at: tipoArancel._updated_at,
    _deleted_at: tipoArancel._deleted_at,

    _user_created: tipoArancel._user_created_relacion?.username ?? null,
    _user_update: tipoArancel._user_update_relacion?.username ?? null,
    _user_delete: tipoArancel._user_delete_relacion?.username ?? null,
  };
}
