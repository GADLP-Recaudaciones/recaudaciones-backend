/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: usuario-unidad-organizacional-response.interface.ts
 *
 * Define las interfaces de respuesta del módulo.
 */

/** Unidad organizacional resumida. */
export interface UnidadResumen {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
}

/** Respuesta general de una operación. */
export interface UsuarioUnidadOrganizacionalMessageResponse {
  message: string;
}

/**
 * Respuesta con las unidades organizacionales del usuario.
 *
 * La relación es N:N pura: todas las unidades viven en la tabla puente.
 */
export interface UsuarioUnidadesResponse {
  usuario_id: string;
  unidades: UnidadResumen[];
}

export interface UnidadUsuarioResponse {
  id: string;
  codigo: string;
  nombre: string;
}
