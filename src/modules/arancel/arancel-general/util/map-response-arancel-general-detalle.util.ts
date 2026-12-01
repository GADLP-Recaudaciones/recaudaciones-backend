import { ArancelGeneral } from '../entities/arancel-general.entity';
import { ArancelGeneralCompletoResponse } from '../interface/arancel-general-detalle-response.interface';

export function mapearArancelCompleto(
  arancel: ArancelGeneral,
): ArancelGeneralCompletoResponse {
  return {
    id: arancel.id,
    nombre: arancel.nombre,
    codigo: arancel.codigo,
    descripcion: arancel.descripcion,
    estado: arancel.estado,
    detalles: (arancel.detalles ?? []).map((detalle) => ({
      id: detalle.id,
      arancel_general_id: detalle.arancel_general_id,
      nro_arancel: detalle.nro_arancel,
      grupo: detalle.grupo,
      descripcion: detalle.descripcion,
      monto_variable: detalle.monto_variable,
      monto: detalle.monto_variable ? detalle.monto : null,
      estado: detalle.estado,

      unidad_ejecutora: {
        nombre: detalle.unidad_ejecutora.nombre,
        codigo: detalle.unidad_ejecutora.codigo,

        tipo_arancel: {
          codigo: detalle.unidad_ejecutora.tipo_arancel.codigo,
          nombre: detalle.unidad_ejecutora.tipo_arancel.nombre,
          tipo: detalle.unidad_ejecutora.tipo_arancel.tipo,
          grupo: detalle.unidad_ejecutora.tipo_arancel.grupo,
        },
      },

      tarifas: detalle.monto_variable
        ? []
        : (detalle.tarifas ?? []).map((tarifa) => ({
            id: tarifa.id,
            vigente_desde: tarifa.vigente_desde,
            vigente_hasta: tarifa.vigente_hasta,
            monto: tarifa.monto,
            estado: tarifa.estado,
          })),

      requisitos: (detalle.requisitos ?? [])
        .filter((item) => item._deleted_at === null)
        .sort((a, b) => a.orden - b.orden)
        .map((item) => ({
          id: item.id,
          requisito_id: item.requisito_id,
          nombre: item.requisito.nombre,
          descripcion: item.requisito.descripcion,
          orden: item.orden,
          estado: item.estado,
        })),
      relaciones_padre: (detalle.padres ?? [])
        .filter(
          (relacion) =>
            relacion.estado === 'ACTIVO' &&
            relacion._deleted_at === null &&
            relacion.padre?._deleted_at === null,
        )
        .map((relacion) => ({
          id: relacion.id,
          tipo_relacion: relacion.tipo_relacion,
          estado: relacion.estado,
          detalle: {
            id: relacion.padre.id,
            nro_arancel: relacion.padre.nro_arancel,
            descripcion: relacion.padre.descripcion,
            grupo: relacion.padre.grupo,
          },
        })),
      relaciones_hijo: (detalle.hijos ?? [])
        .filter(
          (relacion) =>
            relacion.estado === 'ACTIVO' &&
            relacion._deleted_at === null &&
            relacion.hijo?._deleted_at === null,
        )
        .map((relacion) => ({
          id: relacion.id,
          tipo_relacion: relacion.tipo_relacion,
          estado: relacion.estado,
          detalle: {
            id: relacion.hijo.id,
            nro_arancel: relacion.hijo.nro_arancel,
            descripcion: relacion.hijo.descripcion,
            grupo: relacion.hijo.grupo,
          },
        })),
    })),
  };
}
