import { Pago } from '../entities/pago.entity';
import { PagoResponse } from '../interface/pago-response.interface';

export function mapearRespuesta(pago: Pago): PagoResponse {
  return {
    id: pago.id,

    // Relaciones
    tramite_id: pago.tramite_id,
    cuenta_bancaria_id: pago.cuenta_bancaria_id,
    banco_origen_id: pago.banco_origen_id,

    // Información del pago
    monto: String(pago.monto),
    moneda: pago.moneda,
    fecha: pago.fecha,
    referencia_pago: pago.referencia_pago,

    // Datos bancarios
    nro_comprobante: pago.nro_comprobante,
    nro_transaccion: pago.nro_transaccion,
    tipo_pago: pago.tipo_pago,

    // Registro y verificación
    origen_registro: pago.origen_registro,
    estado_pago: pago.estado_pago,
    fecha_transaccion: pago.fecha_transaccion,
    fecha_confirmacion: pago.fecha_confirmacion,

    // Datos del pagador
    nombre_pagador: pago.nombre_pagador,
    documento_pagador: pago.documento_pagador,
    cuenta_origen: pago.cuenta_origen,

    // QR
    fecha_expiracion_qr: pago.fecha_expiracion_qr,

    // Observaciones
    observacion: pago.observacion,
    motivo_rechazo: pago.motivo_rechazo,
    observacion_verificacion: pago.observacion_verificacion,

    // Verificación
    verificado_por_id: pago.verificado_por_id,

    // Estado administrativo
    estado: pago.estado,

    // Auditoría
    created_at: pago.created_at,
    updated_at: pago.updated_at,
    deleted_at: pago.deleted_at,

    user_created: pago.user_created,
    user_update: pago.user_update,
    user_delete: pago.user_delete,

    // Responsables
    responsable_creacion: pago.user_created_relacion?.username ?? null,
    responsable_actualizacion: pago.user_update_relacion?.username ?? null,
    responsable_verificacion: pago.verificado_por?.username ?? null,
  };
}
