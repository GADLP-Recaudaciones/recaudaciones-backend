export interface ArancelRequisitoResponse {
  id: string;
  arancel_detalle_id: string;
  nro_arancel: string;
  descripcion_arancel: string;
  requisito_id: string;
  codigo_requisito: string;
  descripcion_requisito: string;
  orden: number;
  estado: string;
  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelRequisitoMessageResponse {
  message: string;
}
