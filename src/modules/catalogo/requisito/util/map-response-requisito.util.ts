/**
 * Módulo: Catálogo - Requisito
 * Archivo: map-response-requisito.util.ts
 * Descripción:
 * Proporciona una función auxiliar para mapear
 * datos de los requisitos.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

import { Requisito } from '../entities/requisito.entity';
import { RequisitoResponse } from '../interface/requisito-response.interface';

/**
 * Transforma una entidad Requisito en su estructura de respuesta.
 *
 * Incluye los datos de los responsables de creación,
 * actualización y baja lógica cuando sus relaciones están disponibles.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export function mapearRespuesta(requisito: Requisito): RequisitoResponse {
  return {
    id: requisito.id,
    codigo: requisito.codigo,
    nombre: requisito.nombre,
    descripcion: requisito.descripcion,
    estado: requisito.estado,

    _created_at: requisito.createdAt,
    _updated_at: requisito.updatedAt,
    _deleted_at: requisito.deletedAt,

    _user_created: requisito._user_created_relacion?.username ?? null,

    _user_update: requisito._user_update_relacion?.username ?? null,

    _user_delete: requisito._user_delete_relacion?.username ?? null,
  };
}
