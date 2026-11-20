export interface ArancelTarifaResponse {
  id: string;
  arancel_detalle_id: string;
  nro_arancel: string | null;
  descripcion: string | null;
  arancel_general: string | null;
  unidad_ejecutora: string | null;
  vigente_desde: string;
  vigente_hasta: string | null;
  monto: string;
  estado: string;
  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelTarifaMessageResponse {
  message: string;
}
