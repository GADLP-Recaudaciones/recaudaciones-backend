import { ArancelGeneral } from '../entities/arancel-general.entity';
import { ArancelGeneralDetalleResponse } from '../interface/arancel-general-detalle-response.interface';

export function mapearRespuestaDetalle(
  arancel: ArancelGeneral,
): ArancelGeneralDetalleResponse {
  return {
    id: arancel.id,
    nombre: arancel.nombre,
    descripcion: arancel.descripcion ?? null,
    estado: arancel.estado,

    _created_at: arancel._created_at,
    _updated_at: arancel._updated_at,
    _deleted_at: arancel._deleted_at,

    _user_created: arancel._user_created_relacion?.username ?? null,
    _user_update: arancel._user_update_relacion?.username ?? null,
    _user_delete: arancel._user_delete_relacion?.username ?? null,

    detalles: (arancel.detalles ?? []).map((detalle) => ({
      id: detalle.id,
      nro_arancel: detalle.nro_arancel,
      grupo: detalle.grupo,
      descripcion: detalle.descripcion,
      monto_variable: detalle.monto_variable,
      estado: detalle.estado,

      unidad_ejecutora: {
        id: detalle.unidad_ejecutora.id,
        nombre: detalle.unidad_ejecutora.nombre,
        codigo: detalle.unidad_ejecutora.codigo,
        estado: detalle.unidad_ejecutora.estado,

        unidad_organizacional: {
          id: detalle.unidad_ejecutora.unidad_organizacional.id,
          nombre: detalle.unidad_ejecutora.unidad_organizacional.nombre,
        },

        tipo_arancel: {
          id: detalle.unidad_ejecutora.tipo_arancel.id,
          codigo: detalle.unidad_ejecutora.tipo_arancel.codigo,
          nombre: detalle.unidad_ejecutora.tipo_arancel.nombre,
          tipo: detalle.unidad_ejecutora.tipo_arancel.tipo,
          grupo: detalle.unidad_ejecutora.tipo_arancel.grupo,
          estado: detalle.unidad_ejecutora.tipo_arancel.estado,
        },
      },
    })),
  };
}
