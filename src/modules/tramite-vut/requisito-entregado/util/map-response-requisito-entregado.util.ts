import { RequisitoEntregado } from '../entities/requisito-entregado.entity';
import { RequisitoEntregadoResponse } from '../interface/requisito-entregado-response.interface';

export function mapearRespuesta(
  requisitoEntregado: RequisitoEntregado,
): RequisitoEntregadoResponse {
  return {
    id: requisitoEntregado.id,
    tramite_id: requisitoEntregado.tramite_id,
    arancel_requisito_id: requisitoEntregado.arancel_requisito_id,
    entregado: requisitoEntregado.entregado,
    observacion: requisitoEntregado.observacion,
    verificado_por: requisitoEntregado.verificado_por,
    fecha_verificacion: requisitoEntregado.fecha_verificacion,
    estado: requisitoEntregado.estado,
    responsable_verificacion:
      requisitoEntregado.usuarioVerificador?.username ?? null,
    responsable_creacion: requisitoEntregado.usuarioCreador?.username ?? null,
    responsable_actualizacion:
      requisitoEntregado.usuarioActualizador?.username ?? null,
  };
}
