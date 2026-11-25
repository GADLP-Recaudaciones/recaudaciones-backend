/**
 * Módulo: Catálogo - UFV
 * Archivo: ufv-response.interface.ts
 * Descripción:
 * Define las interfaces utilizadas para estructurar las respuestas
 * del módulo UFV, incluyendo responsables y mensajes de operación.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

/**
 * Interfaz: UfvResponse
 * Descripción:
 * Define la estructura de los datos UFV que se entregan en las consultas,
 * incluyendo los responsables de creación y actualización.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface UfvResponse {
  id: string;
  fecha: string;
  valor: string;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

/**
 * Interfaz: UfvSuccessResponse
 * Descripción:
 * Define una respuesta general de operación con indicador de éxito y mensaje.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface UfvMessageResponse {
  message: string;
}
