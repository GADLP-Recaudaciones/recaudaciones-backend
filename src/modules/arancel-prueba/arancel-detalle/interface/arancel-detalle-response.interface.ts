export interface ArancelDetalleResponse {
  id: string;
  arancel_general_id: string;
  arancel_general: string;
  unidad_ejecutora_id: string;
  unidad_ejecutora: string;
  nro_arancel: string;
  descripcion: string;
  monto_variable: boolean;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface ArancelDetalleMessageResponse {
  message: string;
}
