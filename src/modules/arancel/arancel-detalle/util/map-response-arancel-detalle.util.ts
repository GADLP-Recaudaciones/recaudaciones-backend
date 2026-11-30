import { ArancelDetalle } from '../entities/arancel-detalle.entity';
import {
  ArancelDetalleResponse,
  ArancelDetalleRelacionItem,
} from '../interface/arancel-detalle-response.interface';

export function mapearRespuesta(
  detalle: ArancelDetalle,
): ArancelDetalleResponse {
  const padres: ArancelDetalleRelacionItem[] = (detalle.padres ?? [])
    .filter(
      (r) =>
        r.estado === 'ACTIVO' &&
        r._deleted_at === null &&
        r.padre?.estado === 'ACTIVO' &&
        r.padre?._deleted_at === null,
    )
    .map((r) => ({
      id: r.padre.id,
      nro_arancel: r.padre.nro_arancel,
      descripcion: r.padre.descripcion,
      tipo_relacion: r.tipo_relacion,
    }));

  const hijos: ArancelDetalleRelacionItem[] = (detalle.hijos ?? [])
    .filter(
      (r) =>
        r.estado === 'ACTIVO' &&
        r._deleted_at === null &&
        r.hijo?.estado === 'ACTIVO' &&
        r.hijo?._deleted_at === null,
    )
    .map((r) => ({
      id: r.hijo.id,
      nro_arancel: r.hijo.nro_arancel,
      descripcion: r.hijo.descripcion,
      tipo_relacion: r.tipo_relacion,
    }));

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
    padres,
    hijos,
    _created_at: detalle._created_at,
    _updated_at: detalle._updated_at,
    _deleted_at: detalle._deleted_at,
    _user_created: detalle._user_created_relacion?.username ?? null,
    _user_update: detalle._user_update_relacion?.username ?? null,
    _user_delete: detalle._user_delete_relacion?.username ?? null,
  };
}
