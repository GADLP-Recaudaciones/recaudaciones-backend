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
 * `principal` es la unidad que vive en usuario.unidad_organizacional_id
 * y `adicionales` las que viven en la tabla puente.
 */
export interface UsuarioUnidadesResponse {
  usuario_id: string;
  principal: UnidadResumen | null;
  adicionales: UnidadResumen[];
}

export interface UnidadUsuarioResponse {
  id: string;
  codigo: string;
  nombre: string;
}
