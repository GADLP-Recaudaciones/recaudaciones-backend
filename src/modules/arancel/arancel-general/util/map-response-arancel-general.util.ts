import { ArancelGeneral } from '../entities/arancel-general.entity';
import { ArancelGeneralResponse } from '../interface/arancel-general-response.interface';

export function mapearRespuesta(
  arancel: ArancelGeneral,
): ArancelGeneralResponse {
  return {
    id: arancel.id,
    nombre: arancel.nombre,
    descripcion: arancel.descripcion ?? null,
    estado: arancel.estado,
    responsable_creacion: arancel.usuario_creador?.username ?? null,
    responsable_actualizacion: arancel.usuario_actualizador?.username ?? null,
  };
}
