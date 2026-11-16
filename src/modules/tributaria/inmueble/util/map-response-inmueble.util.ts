import { Inmueble } from '../entities/inmueble.entity';
import { InmuebleResponse } from '../interface/inmueble-response.interface';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: map-response-inmueble.util.ts
 * Descripción:
 * Convierte una entidad Inmueble a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(entidad: Inmueble): InmuebleResponse {
  return {
    id: entidad.id,
    subtipo_tramite_id: entidad.subtipo_tramite_id,
    subtipo_tramite_nombre: entidad.subtipo_tramite?.nombre ?? null,
    codigo_catastral: entidad.codigo_catastral,
    folio_real: entidad.folio_real,
    direccion: entidad.direccion,
    localidad: entidad.localidad,
    urbano_rural: entidad.urbano_rural,
    superficie_total: entidad.superficie_total,
    tipo_vivienda: entidad.tipo_vivienda,
    valor_catastral: entidad.valor_catastral,
    gestion: entidad.gestion,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}