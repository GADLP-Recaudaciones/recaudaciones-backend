/**
 * Módulo: Seguridad - Usuario
 * Archivo: usuario-response.interface.ts
 *
 * Descripción:
 * Define las interfaces utilizadas para estructurar
 * las respuestas del módulo Usuario.
 *
 * Desarrollado por: Missael Apaza - Fecha: 11/11/2026
 */


/**
 * Interfaz: UsuarioResponse
 *
 * Descripción:
 * Define la estructura de los datos de un usuario
 * que se entregan en las consultas.
 *
 * Incluye los responsables de creación, actualización
 * y eliminación cuando sus relaciones están disponibles.
 */
export interface UsuarioResponse {
  id: string;
  username: string | null;
  email: string;
  ci: string;
  nombres: string | null;
  apellido_paterno: string | null;
  apellido_materno: string | null;
  celular: string | null;
  estado: string;
  ultimo_acceso: Date | null;

  /** Sucursal del usuario (resumida). */
  sucursal: {
    id: string;
    nombre: string;
  } | null;

  /** Ventanilla del usuario dentro de su sucursal. */
  ventanilla: string | null;

    /**
   * Unidades organizacionales del usuario (N:N).
   *
   * Se mantiene como arreglo vacío en el listado por compatibilidad de
   * forma. El detalle se obtiene desde
   * `/usuario-unidad-organizacional/usuario/:id`.
   */
  unidades_organizacionales: Array<{
    id: string;
    codigo: string;
    nombre: string;
  }>;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  responsable_eliminacion: string | null;
  fecha_creacion: Date | null;
  fecha_actualizacion: Date | null;
}

/**
 * Interfaz: UsuarioMessageResponse
 *
 * Descripción:
 * Define una respuesta general para las operaciones
 * de creación, actualización y cambio de estado.
 */
export interface UsuarioMessageResponse {
  message: string;
}