/**
 * Módulo: Catálogo - Banco
 * Archivo: map-response-banco.util.ts
 * Descripción:
 * Proporciona una función auxiliar para mapear
 * datos de los intereses.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

import { Banco } from '../entities/banco.entity';
import { BancoResponse } from '../interface/banco-response.interface';

/**
 * Transforma una entidad Banco en su estructura de respuesta.
 *
 * Incluye los datos de los responsables de creación
 * y actualización cuando sus relaciones están disponibles.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export function mapearRespuesta(banco: Banco): BancoResponse {
  return {
    id: banco.id,
    nombre: banco.nombre,
    codigo_bc: banco.codigo_bc,
    estado: banco.estado,
    _created_at: banco.createdAt,
    _updated_at: banco.updatedAt,
    _deleted_at: banco.deletedAt,

    _user_created: banco._user_created_relacion?.username ?? null,

    _user_update: banco._user_update_relacion?.username ?? null,

    _user_delete: banco._user_delete_relacion?.username ?? null,
  };
}
