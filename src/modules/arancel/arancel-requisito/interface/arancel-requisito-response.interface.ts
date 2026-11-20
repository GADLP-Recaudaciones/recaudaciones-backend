export interface ArancelRequisitoResponse {
  id: string;
  arancel_detalle_id: string;
  nro_arancel: string;
  descripcion_arancel: string;
  requisito_id: string;
  codigo_requisito: string;
  descripcion_requisito: string;
  obligado: boolean;
  orden: number;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface ArancelRequisitoMessageResponse {
  message: string;
}
