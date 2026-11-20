export interface DerivacionResponse {
  id: string;
  tramite_id: string;
  unidad_organizacional_destino_id: string;
  unidad_organizacional_destino: {
    id: string;
    codigo: string;
    nombre: string;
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
