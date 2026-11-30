/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-calculo-response.interface.ts
 */

export interface ArancelCalculoResponse {
  id: string;
  arancel_detalle_id: string;
  nombre: string;
  vigencia_desde: Date;
  vigencia_hasta: Date | null;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelCalculoMessageResponse {
  message: string;
}
