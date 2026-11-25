/**
 * Módulo: Seguridad - Permiso
 * Archivo: map-response-permiso.util.ts
 * Descripción:
 * Transforma una entidad Permiso en su estructura de respuesta.
 */

import { Permiso } from '../entities/permiso.entity';
import { PermisoResponse } from '../interfaces/permiso-response.interface';

export function mapearRespuesta(permiso: Permiso): PermisoResponse {
  return {
    id: permiso.id,
    modulo_id: permiso.modulo_id,
    modulo_codigo: permiso.modulo?.codigo ?? '',
    modulo_nombre: permiso.modulo?.nombre ?? '',
    codigo: permiso.codigo,
    descripcion: permiso.descripcion,
    estado: permiso.estado,
    responsable_creacion: permiso.usuario_creador?.username ?? null,
    responsable_actualizacion: permiso.usuario_actualizador?.username ?? null,

    fecha_creacion: permiso.createdAt ?? null,
    fecha_actualizacion: permiso.updatedAt ?? null,
  };
}