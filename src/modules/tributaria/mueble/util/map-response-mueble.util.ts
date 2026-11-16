import { Mueble } from '../entities/mueble.entity';
import { MuebleResponse } from '../interface/mueble-response.interface';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: map-response-mueble.util.ts
 * Descripción:
 * Convierte una entidad Mueble a la estructura pública.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export function mapearRespuesta(entidad: Mueble): MuebleResponse {
  return {
    id: entidad.id,
    tipo_bien: entidad.tipo_bien,
    descripcion: entidad.descripcion,
    matricula: entidad.matricula,
    marca: entidad.marca,
    modelo: entidad.modelo,
    anio: entidad.anio,
    placa: entidad.placa,
    valor: entidad.valor,
    detalle: entidad.detalle,
    ruta: entidad.ruta,
    codigo_catastral: entidad.codigo_catastral,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}