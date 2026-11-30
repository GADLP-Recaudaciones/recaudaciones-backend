export interface PagoResponse {
  id: string;

  // Relaciones
  tramite_id: string;
  cuenta_bancaria_id: string;
  banco_origen_id: string | null;

  // Información del pago
  monto: string;
  moneda: string;
  fecha: string;
  referencia_pago: string;

  // Datos bancarios
  nro_comprobante: string | null;
  nro_transaccion: string | null;
  tipo_pago: string;

  // Registro y verificación
  origen_registro: string;
  estado_pago: string;
  fecha_transaccion: Date | null;
  fecha_confirmacion: Date | null;

  // Datos del pagador
  nombre_pagador: string | null;
  documento_pagador: string | null;
  cuenta_origen: string | null;

  // QR
  fecha_expiracion_qr: Date | null;

  // Observaciones
  observacion: string | null;
  motivo_rechazo: string | null;
  observacion_verificacion: string | null;

  // Verificación
  verificado_por_id: string | null;

  // Estado administrativo
  estado: string;

  // Auditoría
  created_at: Date;
  updated_at: Date | null;
  deleted_at: Date | null;

  user_created: string;
  user_update: string | null;
  user_delete: string | null;

  // Responsables
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  responsable_verificacion: string | null;
}

export interface PagoMessageResponse {
  message: string;
}
