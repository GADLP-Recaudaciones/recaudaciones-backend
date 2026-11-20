import { ArancelRequisito } from '../entities/arancel-requisito.entity';
import { ArancelRequisitoResponse } from '../interface/arancel-requisito-response.interface';

export function mapearRespuesta(
  registro: ArancelRequisito,
): ArancelRequisitoResponse {
  return {
    id: registro.id,
    arancel_detalle_id: registro.arancel_detalle_id,
    nro_arancel: registro.arancel_detalle?.nro_arancel ?? '',
    descripcion_arancel: registro.arancel_detalle?.descripcion ?? '',
    requisito_id: registro.requisito_id,
    codigo_requisito: registro.requisito?.codigo ?? '',
    descripcion_requisito: registro.requisito?.descripcion ?? '',
    obligado: registro.obligado,
    orden: registro.orden,
    estado: registro.estado,
    responsable_creacion: registro.usuario_creador?.username ?? null,
    responsable_actualizacion: registro.usuario_actualizador?.username ?? null,
  };
}
