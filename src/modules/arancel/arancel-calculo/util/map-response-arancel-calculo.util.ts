import { ArancelCalculo } from '../entities/arancel-calculo.entity';
import { ArancelCalculoResponse } from '../interface/arancel-calculo-response.interface';

export function mapearRespuesta(
  calculo: ArancelCalculo,
): ArancelCalculoResponse {
  return {
    id: calculo.id,
    arancel_detalle_id: calculo.arancel_detalle_id,
    nombre: calculo.nombre,
    vigencia_desde: calculo.vigencia_desde,
    vigencia_hasta: calculo.vigencia_hasta,
    origen_calculo: calculo.origen_calculo,
    tipo_calculo: calculo.tipo_calculo,
    configuracion: calculo.configuracion,
    estado: calculo.estado,

    _created_at: calculo._created_at,
    _updated_at: calculo._updated_at,
    _deleted_at: calculo._deleted_at,

    _user_created: calculo._user_created,
    _user_update: calculo._user_update,
    _user_delete: calculo._user_delete,
  };
}
