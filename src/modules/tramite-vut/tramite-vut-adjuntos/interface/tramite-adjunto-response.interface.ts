export interface TramiteAdjuntoResponse {
  id: string;
  requisito_entregado_id: string;
  nombre_origen: string;
  nombre_archivo: string;
  mime_type: string;
  extension: string;
  descripcion: string | null;
  estado: string;
  created_at: Date;
}

export interface TramiteAdjuntoMessageResponse {
  message: string;
}
