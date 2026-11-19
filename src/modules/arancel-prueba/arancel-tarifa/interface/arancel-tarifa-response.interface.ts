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
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface ArancelTarifaMessageResponse {
  message: string;
}
