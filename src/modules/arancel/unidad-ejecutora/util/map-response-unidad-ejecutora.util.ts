import { UnidadEjecutora } from '../entities/unidad-ejecutora.entity';
import { UnidadEjecutoraResponse } from '../interfaces/unidad-ejecutora-response.interface';

export function mapearRespuesta(
  unidad: UnidadEjecutora,
): UnidadEjecutoraResponse {
  return {
    id: unidad.id,
    tipo_arancel_id: unidad.tipo_arancel_id,
    tipo_arancel: unidad.tipo_arancel?.nombre ?? '',
    unidad_organizacional_id: unidad.unidad_organizacional_id,
    unidad_organizacional: unidad.unidad_organizacional?.nombre ?? '',

    nombre: unidad.nombre,
    codigo: unidad.codigo,
    estado: unidad.estado,
    _created_at: unidad._created_at,
    _updated_at: unidad._updated_at,
    _deleted_at: unidad._deleted_at,

    _user_created: unidad._user_created_relacion?.username ?? null,
    _user_update: unidad._user_update_relacion?.username ?? null,
    _user_delete: unidad._user_delete_relacion?.username ?? null,
  };
}
