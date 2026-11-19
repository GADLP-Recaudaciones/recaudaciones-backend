export interface UnidadEjecutoraResponse {
  id: string;
  tipo_arancel_id: string;
  tipo_arancel: string | null;
  nombre: string;
  codigo: string;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface UnidadEjecutoraMessageResponse {
  message: string;
}
