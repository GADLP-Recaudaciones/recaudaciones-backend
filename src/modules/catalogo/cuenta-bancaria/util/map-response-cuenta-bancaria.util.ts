import { CuentaBancaria } from '../entities/cuenta-bancaria.entity';
import { CuentaBancariaResponse } from '../interfaces/cuenta-bancaria-response.interface';

/**
 * Convierte una entidad CuentaBancaria a la estructura
 * pública definida para las respuestas del servicio.
 */
export function mapearRespuesta(
  cuenta: CuentaBancaria,
): CuentaBancariaResponse {
  return {
    id: cuenta.id,
    banco_id: cuenta.banco_id,
    unidad_organizacional_id: cuenta.unidad_organizacional_id,
    unidad_organizacional_nombre: cuenta.unidad_organizacional?.nombre ?? null,
    nro_cuenta: cuenta.nro_cuenta,
    nombre_cuenta: cuenta.nombre_cuenta,
    tipo: cuenta.tipo,
    estado: cuenta.estado,

    _created_at: cuenta.createdAt,
    _updated_at: cuenta.updatedAt,
    _deleted_at: cuenta.deletedAt,

    _user_created: cuenta._user_created_relacion?.username ?? null,

    _user_update: cuenta._user_update_relacion?.username ?? null,

    _user_delete: cuenta._user_delete_relacion?.username ?? null,
  };
}
