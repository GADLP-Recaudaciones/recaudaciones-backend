export interface TramiteAdjuntoResponse {
  id: string;
  tramite_id: string;
  nro_tramite: string;
  nombre_origen: string;
  nombre_archivo: string;
  ruta_archivo: string;
  mime_type: string;
  extension: string;
  tamanio: string;
  descripcion: string | null;
  estado: string;
  createdAt: Date;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface TramiteAdjuntoMessageResponse {
  message: string;
}
