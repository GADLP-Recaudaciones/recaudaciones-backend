/**
 * Módulo: Catálogo - Requisito
 * Archivo: requisito-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta para las operaciones
 * del catálogo de requisitos.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

/**
 * Respuesta con los datos de un requisito.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface RequisitoResponse {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

/**
 * Respuesta utilizada al registrar un requisito.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface RequisitoCreateResponse {
  message: string;
}

/**
 * Respuesta genérica para operaciones de actualización
 * y cambio de estado.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface RequisitoMessageResponse {
  message: string;
}
