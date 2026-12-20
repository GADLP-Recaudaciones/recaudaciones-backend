/**
 * Módulo: Catálogo - Sucursal
 * Archivo: map-response-sucursal.util.ts
 * Transforma una entidad Sucursal en su estructura de respuesta.
 */

import { Sucursal } from '../entities/sucursal.entity';
import { SucursalResponse } from '../interface/sucursal-response.interface';

export function mapearRespuesta(sucursal: Sucursal): SucursalResponse {
  return {
    id: sucursal.id,
    nombre: sucursal.nombre,
    descripcion: sucursal.descripcion,
    direccion: sucursal.direccion,
    estado: sucursal.estado,
    _created_at: sucursal.createdAt,
    _updated_at: sucursal.updatedAt,
    _deleted_at: sucursal.deletedAt,

    _user_created: sucursal._user_created_relacion?.username ?? null,

    _user_update: sucursal._user_update_relacion?.username ?? null,

    _user_delete: sucursal._user_delete_relacion?.username ?? null,
  };
}