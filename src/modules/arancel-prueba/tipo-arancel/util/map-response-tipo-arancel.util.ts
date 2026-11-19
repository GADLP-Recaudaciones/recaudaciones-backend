import { TipoArancel } from '../entities/tipo-arancel.entity';
import { TipoArancelResponse } from '../interfaces/tipo-arancel-response.interface';

export function mapearRespuesta(tipoArancel: TipoArancel): TipoArancelResponse {
  return {
    id: tipoArancel.id,
    codigo: tipoArancel.codigo,
    nombre: tipoArancel.nombre,
    tipo: tipoArancel.tipo,
    grupo: tipoArancel.grupo,
    estado: tipoArancel.estado,

    responsable_creacion: tipoArancel.usuario_creador?.username ?? null,

    responsable_actualizacion:
      tipoArancel.usuario_actualizador?.username ?? null,

    responsable_eliminacion: tipoArancel.usuario_eliminador?.username ?? null,

    createdAt: tipoArancel.createdAt,
    updatedAt: tipoArancel.updatedAt,
    deletedAt: tipoArancel.deletedAt,
  };
}
