export interface PagoResponse {
  id: string;
  cotizacion_id: string | null;
  tipo: string;
  monto: string;
  fecha_pago: Date;
  cuenta_destino_id: string | null;
  nro_comprobante: string | null;
  nro_transaccion: string | null;
  estado_pago: string;
  verificado_por_id: string | null;
  fecha_verificacion: Date | null;
  referencia_sigep: string | null;
  observaciones: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  responsable_verificacion: string | null;
}

export interface PagoMessageResponse {
  message: string;
}
