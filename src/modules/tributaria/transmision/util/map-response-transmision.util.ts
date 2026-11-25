import { Transmision } from '../entities/transmision.entity';
import { TransmisionResponse } from '../interface/transmision-response.interface';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: map-response-transmision.util.ts
 * Descripción:
 * Convierte una entidad Transmision a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(entidad: Transmision): TransmisionResponse {
  const tramite = entidad.tramite;
  const personaNatural = tramite?.persona_natural;
  const personaJuridica = tramite?.persona_juridica;
  const nombreNatural = personaNatural
    ? [personaNatural.nombres, personaNatural.apellido_paterno, personaNatural.apellido_materno]
        .filter(Boolean)
        .join(' ')
    : null;
  return {
    id: entidad.id,
    tramite_id: entidad.tramite_id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    subtipo_tramite_nombre: entidad.subtipo_tramite?.nombre ?? null,
    inmueble_id: entidad.inmueble_id,
    mueble_id: entidad.mueble_id,
    fecha_hecho_generador: entidad.fecha_hecho_generador,
    fecha_liquidacion: entidad.fecha_liquidacion,
    superficie_trans: entidad.superficie_trans,
    base_imponible_doc: entidad.base_imponible_doc,
    base_imponible_dec: entidad.base_imponible_dec,
    ufv_actual: entidad.ufv_actual,
    ufv_hecho_generador: entidad.ufv_hecho_generador,
    estado_transmision: entidad.estado_transmision,
    paso_actual: entidad.paso_actual ?? 'SOLICITUD',
    observaciones: entidad.observaciones,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
    tipo_tramite_id: tramite?.tipo_tramite_id ?? null,
    nro_tramite: tramite?.nro_tramite ?? null,
    fecha_ingreso: tramite?.fecha_ingreso ?? null,
    persona_natural_id: tramite?.persona_natural_id ?? null,
    persona_juridica_id: tramite?.persona_juridica_id ?? null,
    persona_nombre: nombreNatural || personaJuridica?.razon_social || null,
    persona_documento: personaNatural
      ? `${personaNatural.tipo_documento} ${personaNatural.numero_documento}${personaNatural.complemento ? `-${personaNatural.complemento}` : ''}`
      : personaJuridica?.nit ? `NIT ${personaJuridica.nit}` : null,
  };
}
