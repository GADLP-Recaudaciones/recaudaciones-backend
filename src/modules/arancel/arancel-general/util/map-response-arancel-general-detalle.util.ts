import { ArancelGeneral } from '../entities/arancel-general.entity';
import { ArancelGeneralCompletoResponse } from '../interface/arancel-general-detalle-response.interface';

export function mapearArancelCompleto(
  arancel: ArancelGeneral,
): ArancelGeneralCompletoResponse {
  return {
    id: arancel.id,
    unidad_ejecutora_id: arancel.unidad_ejecutora_id,

    unidad_ejecutora: {
      nombre: arancel.unidad_ejecutora.nombre,
      codigo: arancel.unidad_ejecutora.codigo,

      tipo_arancel: {
        codigo: arancel.unidad_ejecutora.tipo_arancel.codigo,
        nombre: arancel.unidad_ejecutora.tipo_arancel.nombre,
        tipo: arancel.unidad_ejecutora.tipo_arancel.tipo,
        grupo: arancel.unidad_ejecutora.tipo_arancel.grupo,
      },
    },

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
      codigo_anterior: detalle.codigo_anterior ?? null,
      estado: detalle.estado,

      tarifas: (detalle.tarifas ?? []).map((tarifa) => ({
        id: tarifa.id,
        vigente_desde: tarifa.vigente_desde,
        vigente_hasta: tarifa.vigente_hasta,
        monto: tarifa.monto,
        tipo: tarifa.tipo,
        descripcion: tarifa.descripcion ?? null,
        tipo_moneda: tarifa.tipo_moneda,
        estado: tarifa.estado,
      })),

      requisitos: (detalle.requisitos ?? [])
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
            codigo_anterior: relacion.padre.codigo_anterior ?? null,
            estado: relacion.padre.estado,
            tarifas: (relacion.padre.tarifas ?? [])
              .filter((t) => t._deleted_at === null)
              .sort(
                (a, b) =>
                  new Date(b.vigente_desde).getTime() -
                  new Date(a.vigente_desde).getTime(),
              )
              .map((t) => ({
                id: t.id,
                vigente_desde: t.vigente_desde,
                vigente_hasta: t.vigente_hasta,
                monto: t.monto,
                tipo: t.tipo,
                descripcion: t.descripcion,
                tipo_moneda: t.tipo_moneda,
                estado: t.estado,
              })),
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
            codigo_anterior: relacion.hijo.codigo_anterior ?? null,
            estado: relacion.hijo.estado,
            tarifas: (relacion.hijo.tarifas ?? [])
              .filter((t) => t._deleted_at === null)
              .sort(
                (a, b) =>
                  new Date(b.vigente_desde).getTime() -
                  new Date(a.vigente_desde).getTime(),
              )
              .map((t) => ({
                id: t.id,
                vigente_desde: t.vigente_desde,
                vigente_hasta: t.vigente_hasta,
                monto: t.monto,
                tipo: t.tipo,
                descripcion: t.descripcion,
                tipo_moneda: t.tipo_moneda,
                estado: t.estado,
              })),
          },
        })),
    })),
  };
}
