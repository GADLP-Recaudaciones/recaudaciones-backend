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
    numero_inmueble: entidad.numero_inmueble,
    codigo_catastral: entidad.codigo_catastral,
    folio_real: entidad.folio_real,
    direccion: entidad.direccion,
    latitud: entidad.latitud,
    longitud: entidad.longitud,
    superficie_transferida: entidad.superficie_transferida,
    localidad: entidad.localidad,
    zona: entidad.zona,
    superficie_total: entidad.superficie_total,
    tipo_inmueble: entidad.tipo_inmueble,
    valor_catastral: entidad.valor_catastral,
    unidad_medida: entidad.unidad_medida,
    gestion_catastro: entidad.gestion_catastro,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
