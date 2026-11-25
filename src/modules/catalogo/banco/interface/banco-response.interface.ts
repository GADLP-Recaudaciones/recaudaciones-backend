/**
 * Interfaz: BancoResponse
 * Descripción:
 * Define los datos que se mostrarán al consultar el Banco.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface BancoResponse {
  id: string;
  nombre: string;
  codigo_bc: string;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

/**
 * Interfaz: BancoMessageResponse
 * Descripción:
 * Define la respuesta de una operación mediante un mensaje.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export interface BancoMessageResponse {
  message: string;
}
