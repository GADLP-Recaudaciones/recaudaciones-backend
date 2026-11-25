import { PersonaNatural } from '../entities/persona-natural.entity';
import { PersonaNaturalResponse } from '../interface/persona-natural-response.interface';

/**
 * Convierte una entidad PersonaNatural a la estructura
 * pública definida para las respuestas del servicio.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
export function mapearRespuesta(
  persona: PersonaNatural,
): PersonaNaturalResponse {
  return {
    id: persona.id,
    tipo_documento: persona.tipo_documento,
    numero_documento: persona.numero_documento,
    complemento: persona.complemento,
    expedido: persona.expedido,
    nombres: persona.nombres,
    apellido_paterno: persona.apellido_paterno,
    apellido_materno: persona.apellido_materno,
    domicilio: persona.domicilio,
    telefono: persona.telefono,
    email: persona.email,
    fecha_nacimiento: persona.fecha_nacimiento,
    apellido_casada: persona.apellido_casada,
    estado_civil: persona.estado_civil,
    estado: persona.estado,

    _created_at: persona.createdAt,
    _updated_at: persona.updatedAt,
    _deleted_at: persona.deletedAt,

    _user_created: persona._user_created_relacion?.username ?? null,

    _user_update: persona._user_update_relacion?.username ?? null,

    _user_delete: persona._user_delete_relacion?.username ?? null,
  };
}
