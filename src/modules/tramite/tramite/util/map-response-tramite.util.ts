import { Tramite } from '../entities/tramite.entity';
import { TramiteResponse } from '../interface/tramite-response.interface';

export function mapearRespuesta(tramite: Tramite): TramiteResponse {
  const titular =
    tramite.personas?.find(
      (persona) =>
        persona.titular && persona.estado === 'ACTIVO' && !persona.deleted_at,
    ) ?? null;

  const natural = titular?.persona_natural;
  const juridica = titular?.persona_juridica;

  const nombreNatural = natural
    ? [
        natural.nombres,
        natural.apellido_paterno,
        natural.apellido_materno,
        natural.apellido_casada,
      ]
        .filter(Boolean)
        .join(' ')
    : null;

  const nombre = nombreNatural ?? juridica?.razon_social ?? null;

  const documento = natural
    ? natural.numero_documento
    : (juridica?.nit ?? null);

  return {
    id: tramite.id,

    tipo_tramite_id: tramite.tipo_tramite_id,
    tipo_tramite: tramite.tipo_tramite
      ? {
          id: tramite.tipo_tramite.id,
          nombre: tramite.tipo_tramite.nombre,
          grupo: tramite.tipo_tramite.grupo,
        }
      : null,
    tipo_tramite_grupo: tramite.tipo_tramite?.grupo ?? null,

    fecha_ingreso: tramite.fecha_ingreso,
    nro_tramite: tramite.nro_tramite,

    persona_natural_id: titular?.persona_natural_id ?? null,
    persona_juridica_id: titular?.persona_juridica_id ?? null,
    persona: nombre,

    titular: titular
      ? {
          tramite_persona_id: titular.id,
          persona_natural_id: titular.persona_natural_id,
          persona_juridica_id: titular.persona_juridica_id,
          nombre: nombre ?? 'Sin nombre',
          documento,
        }
      : null,

    gestion: tramite.gestion,
    observaciones: tramite.observaciones,
    estado_tramite: tramite.estado_tramite,
    estado: tramite.estado,
  };
}
