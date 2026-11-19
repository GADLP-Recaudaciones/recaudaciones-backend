export interface TipoArancelResponse {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  grupo: string;
  estado: string;

  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  responsable_eliminacion: string | null;

  createdAt: Date;
  updatedAt: Date | null;
  deletedAt: Date | null;
}

export interface TipoArancelMessageResponse {
  message: string;
}
