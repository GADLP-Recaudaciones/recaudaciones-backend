export interface UnidadEjecutoraResponse {
  id: string;
  tipo_arancel_id: string;
  tipo_arancel: string | null;
  unidad_organizacional_id: string;
  unidad_organizacional: string;
  nombre: string;
  codigo: string;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface UnidadEjecutoraMessageResponse {
  message: string;
}
