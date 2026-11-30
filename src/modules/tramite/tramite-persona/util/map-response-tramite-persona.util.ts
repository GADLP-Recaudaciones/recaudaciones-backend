import { TramitePersona } from '../entities/tramite-persona.entity';
import { TramitePersonaResponse } from '../interface/tramite-persona-response.interface';

/**
 * Transforma una entidad TramitePersona en su estructura de respuesta.
 */
export function mapearRespuesta(
  registro: TramitePersona,
): TramitePersonaResponse {
  const natural = registro.persona_natural;
  const juridica = registro.persona_juridica;

  const nombreNatural = natural
    ? [natural.nombres, natural.apellido_paterno, natural.apellido_materno]
        .filter(Boolean)
        .join(' ')
        .trim() || null
    : null;

  const tipo_persona: 'NATURAL' | 'JURIDICA' | null = natural
    ? 'NATURAL'
    : juridica
      ? 'JURIDICA'
      : null;

  return {
    id: registro.id,
    tramite_id: registro.tramite_id,
    persona_natural_id: registro.persona_natural_id,
    persona_juridica_id: registro.persona_juridica_id,
    tipo_persona,
    persona: nombreNatural ?? juridica?.razon_social ?? null,
    titular: registro.titular,
    observacion: registro.observacion,
    estado: registro.estado,
    user_created: registro.user_created ?? null,
    user_update: registro.user_update ?? null,
    user_delete: registro.user_delete ?? null,
  };
}