import { TipoTramiteTributario } from '../entities/tipo-tramite-tributario.entity';
import { TipoTramiteTributarioResponse } from '../interface/tipo-tramite-tributario-response.interface';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: map-response-tipo-tramite-tributario.util.ts
 * Descripción:
 * Convierte una entidad TipoTramiteTributario a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(
  entidad: TipoTramiteTributario,
): TipoTramiteTributarioResponse {
  return {
    id: entidad.id,
    codigo: entidad.codigo,
    nombre: entidad.nombre,
    grupo: entidad.grupo,
    ocurrencia: entidad.ocurrencia,
    descripcion: entidad.descripcion,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
