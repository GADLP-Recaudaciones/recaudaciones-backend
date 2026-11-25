import { SujetoTransmision } from '../entities/sujeto-transmision.entity';
import { SujetoTransmisionResponse } from '../interface/sujeto-transmision-response.interface';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: map-response-sujeto-transmision.util.ts
 * Descripción:
 * Convierte una entidad SujetoTransmision a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: SujetoTransmision,
): SujetoTransmisionResponse {
  const nombreNatural = entidad.persona_natural
    ? [
        entidad.persona_natural.nombres,
        entidad.persona_natural.apellido_paterno,
        entidad.persona_natural.apellido_materno,
      ]
        .filter(Boolean)
        .join(' ')
    : null;

  return {
    id: entidad.id,
    transmision_id: entidad.transmision_id,
    persona_natural_id: entidad.persona_natural_id,
    persona_natural_nombre: nombreNatural || null,
    persona_natural_documento: entidad.persona_natural
      ? `${entidad.persona_natural.tipo_documento} ${entidad.persona_natural.numero_documento}${entidad.persona_natural.complemento ? `-${entidad.persona_natural.complemento}` : ''}`
      : null,
    persona_juridica_id: entidad.persona_juridica_id,
    persona_juridica_razon_social:
      entidad.persona_juridica?.razon_social ?? null,
    persona_juridica_documento: entidad.persona_juridica?.nit
      ? `NIT ${entidad.persona_juridica.nit}`
      : null,
    rol: entidad.rol,
    parentesco: entidad.parentesco,
    participacion: entidad.participacion,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
