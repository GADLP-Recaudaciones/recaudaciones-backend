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
    numero_mueble: entidad.numero_mueble,
    tipo_bien: entidad.tipo_bien,
    descripcion: entidad.descripcion,
    matricula: entidad.matricula,
    marca: entidad.marca,
    modelo: entidad.modelo,
    anio: entidad.anio,
    placa: entidad.placa,
    valor: entidad.valor,
    detalle: entidad.detalle,
    eslora: entidad.eslora,
    material_construccion: entidad.material_construccion,
    potencia_motor: entidad.potencia_motor,
    cilindrada: entidad.cilindrada,
    procedencia: entidad.procedencia,
    tipo_casco: entidad.tipo_casco,
    tipo_vehiculo: entidad.tipo_vehiculo,
    estado: entidad.estado,
    responsable_creacion: entidad.usuario_creador?.username ?? null,
    responsable_actualizacion: entidad.usuario_actualizador?.username ?? null,
  };
}
