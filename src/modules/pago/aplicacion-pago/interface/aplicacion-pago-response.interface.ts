export interface AplicacionPagoResponse {
  id: string;
  pago_id: string;
  liquidacion_id: string | null;
  calculo_id: string | null;
  monto: string;
  fecha: Date;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}
export interface AplicacionPagoMessageResponse {
  message: string;
}
