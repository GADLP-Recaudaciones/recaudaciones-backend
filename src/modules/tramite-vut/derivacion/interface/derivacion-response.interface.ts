export interface DerivacionResponse {
  id: string;
  tramite_id: string;
  dependencia_destino_id: string;
  dependencia_destino: {
    id: string;
    codigo: string;
    nombre: string;
    abreviacion: string | null;
  };
  fecha_derivacion: Date;
  estado_derivacion: string;
  recibido_por: string | null;
  fecha_recepcion: Date | null;
  observacion: string | null;
  estado: string;
  createdAt: Date;
  updatedAt: Date | null;
}

export interface DerivacionMessageResponse {
  message: string;
}
