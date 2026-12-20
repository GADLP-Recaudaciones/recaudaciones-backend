import { ArancelDetalle } from '../entities/arancel-detalle.entity';
import { ArancelDetalleResponse } from '../interface/arancel-detalle-response.interface';

export function mapearRespuesta(
  detalle: ArancelDetalle,
): ArancelDetalleResponse {
  return {
    id: detalle.id,
    arancel_general_id: detalle.arancel_general_id,
    arancel_general: detalle.arancel_general?.nombre ?? '',

    nro_arancel: detalle.nro_arancel,
    grupo: detalle.grupo,
    descripcion: detalle.descripcion,
    codigo_anterior: detalle.codigo_anterior ?? null,

    estado: detalle.estado,

    padres: (detalle.padres ?? []).map((relacion) => ({
      id: relacion.padre.id,
      nro_arancel: relacion.padre.nro_arancel,
      descripcion: relacion.padre.descripcion,
      grupo: relacion.padre.grupo,
      codigo_anterior: relacion.padre.codigo_anterior ?? null,
      tipo_relacion: relacion.tipo_relacion,
      estado: relacion.estado,
    })),

    hijos: (detalle.hijos ?? []).map((relacion) => ({
      id: relacion.hijo.id,
      nro_arancel: relacion.hijo.nro_arancel,
      descripcion: relacion.hijo.descripcion,
      grupo: relacion.hijo.grupo,
      codigo_anterior: relacion.hijo.codigo_anterior ?? null,
      tipo_relacion: relacion.tipo_relacion,
      estado: relacion.estado,
    })),

    _created_at: detalle._created_at,
    _updated_at: detalle._updated_at,
    _deleted_at: detalle._deleted_at,

    _user_created: detalle._user_created_relacion?.username ?? null,
    _user_update: detalle._user_update_relacion?.username ?? null,
    _user_delete: detalle._user_delete_relacion?.username ?? null,
  };
}
