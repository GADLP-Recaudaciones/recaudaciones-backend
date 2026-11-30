/**
 * Módulo: Catálogo - UFV
 * Archivo: map-response-ufv.util.ts
 * Descripción:
 * Proporciona una función auxiliar para mapear
 * datos de los intereses.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

import { Ufv } from '../entities/ufv.entity';
import { UfvResponse } from '../interface/ufv-response.interface';

/**
 * Transforma una entidad UFV en su estructura de respuesta.
 *
 * Incluye los datos de los responsables de creación
 * y actualización cuando sus relaciones están disponibles.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export function mapearRespuesta(ufv: Ufv): UfvResponse {
  return {
    id: ufv.id,
    fecha: ufv.fecha,
    valor: String(ufv.valor),
    estado: ufv.estado,

    _created_at: ufv.createdAt,
    _updated_at: ufv.updatedAt,
    _deleted_at: ufv.deletedAt,

    _user_created: ufv._user_created_relacion?.username ?? null,

    _user_update: ufv._user_update_relacion?.username ?? null,

    _user_delete: ufv._user_delete_relacion?.username ?? null,
  };
}
