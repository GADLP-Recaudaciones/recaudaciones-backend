import { Tramite } from '../entities/tramite.entity';
import { TramiteResponse } from '../interface/tramite-response.interface';

export function mapearRespuesta(tramite: Tramite): TramiteResponse {
  const natural = tramite.persona_natural;
  const juridica = tramite.persona_juridica;
  const nombreNatural = natural
    ? [natural.nombres, natural.apellido_paterno, natural.apellido_materno].filter(Boolean).join(' ')
    : null;
  return {
    id: tramite.id,
    tipo_tramite_id: tramite.tipo_tramite_id,
    tipo_tramite: tramite.tipo_tramite ? { id: tramite.tipo_tramite.id, nombre: tramite.tipo_tramite.nombre } : null,
    fecha_ingreso: tramite.fecha_ingreso,
    nro_tramite: tramite.nro_tramite,
    persona_natural_id: tramite.persona_natural_id,
    persona_juridica_id: tramite.persona_juridica_id,
    persona: nombreNatural ?? juridica?.razon_social ?? null,
    gestion: tramite.gestion,
    observaciones: tramite.observaciones,
    estado_tramite: tramite.estado_tramite,
    estado: tramite.estado,
  };
}
