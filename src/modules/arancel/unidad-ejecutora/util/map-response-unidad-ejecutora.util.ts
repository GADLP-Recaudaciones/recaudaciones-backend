import { UnidadEjecutora } from '../entities/unidad-ejecutora.entity';
import { UnidadEjecutoraResponse } from '../interfaces/unidad-ejecutora-response.interface';

export function mapearRespuesta(
  unidad: UnidadEjecutora,
): UnidadEjecutoraResponse {
  return {
    id: unidad.id,
    tipo_arancel_id: unidad.tipo_arancel_id,
    tipo_arancel: unidad.tipo_arancel?.nombre ?? null,
    nombre: unidad.nombre,
    codigo: unidad.codigo,
    estado: unidad.estado,
    responsable_creacion: unidad.usuario_creador?.username ?? null,
    responsable_actualizacion: unidad.usuario_actualizador?.username ?? null,
  };
}
