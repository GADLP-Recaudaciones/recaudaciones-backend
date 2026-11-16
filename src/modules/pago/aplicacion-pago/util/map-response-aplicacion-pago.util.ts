import { AplicacionPago } from '../entities/aplicacion-pago.entity';
import { AplicacionPagoResponse } from '../interface/aplicacion-pago-response.interface';

export function mapearRespuesta(
  aplicacion: AplicacionPago,
): AplicacionPagoResponse {
  return {
    id: aplicacion.id,
    pago_id: aplicacion.pago_id,
    liquidacion_id: aplicacion.liquidacion_id,
    calculo_id: aplicacion.calculo_id,
    monto: String(aplicacion.monto),
    fecha: aplicacion.fecha,
    estado: aplicacion.estado,
    responsable_creacion: aplicacion.usuario_creador?.username ?? null,
    responsable_actualizacion:
      aplicacion.usuario_actualizador?.username ?? null,
  };
}
