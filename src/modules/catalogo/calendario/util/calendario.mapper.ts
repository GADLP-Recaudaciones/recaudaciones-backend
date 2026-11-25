/**
 * Módulo: Catálogos - Calendario
 * Archivo: calendario.mapper.ts
 * Descripción:
 * Contiene la función auxiliar que transforma una entidad Calendario
 * en la estructura pública utilizada en las respuestas del servicio.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

import { Calendario } from '../entities/calendario.entity';
import { CalendarioResponse } from '../interface/calendario-response.interface';

/**
 * Convierte una entidad Calendario a la estructura
 * pública definida para las respuestas del servicio.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export function mapearCalendario(calendario: Calendario): CalendarioResponse {
  return {
    id: calendario.id,
    fecha: calendario.fecha,
    dia_habil: calendario.dia_habil,
    descripcion: calendario.descripcion,
    estado: calendario.estado,

    _created_at: calendario.createdAt,
    _updated_at: calendario.updatedAt,
    _deleted_at: calendario.deletedAt,

    _user_created: calendario._user_created_relacion?.username ?? null,

    _user_update: calendario._user_update_relacion?.username ?? null,

    _user_delete: calendario._user_delete_relacion?.username ?? null,
  };
}
