import { PersonaJuridica } from '../entities/persona-juridica.entity';
import { PersonaJuridicaResponse } from '../interface/persona-juridica-response.interface';

/**
 * Convierte una entidad PersonaJuridica a la estructura
 * pública definida para las respuestas del servicio.
 */
export function mapearRespuesta(
  persona: PersonaJuridica,
): PersonaJuridicaResponse {
  return {
    id: persona.id,
    nit: persona.nit,
    razon_social: persona.razon_social,
    domicilio: persona.domicilio,
    telefono: persona.telefono,
    email: persona.email,
    estado: persona.estado,

    _created_at: persona.createdAt,
    _updated_at: persona.updatedAt,
    _deleted_at: persona.deletedAt,

    _user_created: persona._user_created_relacion?.username ?? null,

    _user_update: persona._user_update_relacion?.username ?? null,

    _user_delete: persona._user_delete_relacion?.username ?? null,
  };
}
