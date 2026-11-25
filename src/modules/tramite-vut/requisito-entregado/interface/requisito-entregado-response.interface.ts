export interface RequisitoEntregadoResponse {
  id: string;
  ingreso_tramite_id: string;
  arancel_requisito_id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  orden: number;
  estado_revision: string;
  observacion: string | null;
}

export interface RequisitoEntregadoMessageResponse {
  message: string;
}
