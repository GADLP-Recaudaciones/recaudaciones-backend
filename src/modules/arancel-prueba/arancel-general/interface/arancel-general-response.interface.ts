export interface ArancelGeneralResponse {
  id: string;
  nombre: string;
  descripcion: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface ArancelGeneralMessageResponse {
  message: string;
}
