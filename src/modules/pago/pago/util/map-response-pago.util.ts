import { Pago } from '../entities/pago.entity';
import { PagoResponse } from '../interface/pago-response.interface';

export function mapearRespuesta(pago: Pago): PagoResponse {
  return {
    id: pago.id,
    cotizacion_id: pago.cotizacion_id,
    tipo: pago.tipo,
    monto: String(pago.monto),
    fecha_pago: pago.fecha_pago,
    cuenta_destino_id: pago.cuenta_destino_id,
    nro_comprobante: pago.nro_comprobante,
    nro_transaccion: pago.nro_transaccion,
    estado_pago: pago.estado_pago,
    verificado_por_id: pago.verificado_por_id,
    fecha_verificacion: pago.fecha_verificacion,
    referencia_sigep: pago.referencia_sigep,
    observaciones: pago.observaciones,
    estado: pago.estado,
    responsable_creacion: pago.usuario_creador?.username ?? null,
    responsable_actualizacion: pago.usuario_actualizador?.username ?? null,
    responsable_verificacion: pago.verificado_por?.username ?? null,
  };
}
