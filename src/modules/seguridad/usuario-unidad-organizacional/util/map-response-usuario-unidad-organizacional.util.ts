/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: map-response-usuario-unidad-organizacional.util.ts
 *
 * Transforma la entidad puente y la unidad principal del usuario
 * a la estructura de respuesta.
 */

import { UsuarioUnidadOrganizacional } from '../entities/usuario-unidad-organizacional.entity';
import { UnidadResumen } from '../interface/usuario-unidad-organizacional-response.interface';

/** Mapea una asignación puente a su unidad resumida. */
export function mapearUnidadAdicional(
  asignacion: UsuarioUnidadOrganizacional,
): UnidadResumen {
  return {
    id: asignacion.unidad_organizacional.id,
    codigo: asignacion.unidad_organizacional.codigo,
    nombre: asignacion.unidad_organizacional.nombre,
    tipo: asignacion.unidad_organizacional.tipo,
  };
}