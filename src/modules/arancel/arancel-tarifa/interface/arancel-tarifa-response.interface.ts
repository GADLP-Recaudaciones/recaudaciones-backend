export interface ArancelTarifaResponse {
  id: string;
  arancel_detalle_id: string;

  // Datos del detalle (para contexto)
  nro_arancel: string | null;
  descripcion_detalle: string | null;

  // Datos de la tarifa
  vigente_desde: string;
  vigente_hasta: string | null;
  monto: string;
  tipo: string;
  descripcion: string | null;
  tipo_moneda: string;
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
