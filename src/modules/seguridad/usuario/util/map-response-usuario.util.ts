/**
 * Módulo: Seguridad - Usuario
 * Archivo: map-response-usuario.util.ts
 *
 * Descripción:
 * Proporciona una función auxiliar para transformar
 * una entidad Usuario en su estructura de respuesta.
 *
 * Incluye los nombres de usuario de los responsables
 * de creación, actualización y eliminación lógica,
 * además de la unidad organizacional.
 *
 * Desarrollado por: Missael Apaza - Fecha: 11/11/2026
 */

import { Usuario } from '../entities/usuario.entity';
import { UsuarioResponse } from '../interfaces/usuario-response.interface';

/**
 * Transforma una entidad Usuario en su estructura de respuesta.
 *
 * Obtiene los datos de auditoría y unidad organizacional
 * cuando las relaciones se encuentran disponibles.
 */
export function mapearRespuesta(usuario: Usuario): UsuarioResponse {
  return {
    id: usuario.id,
    username: usuario.username,
    email: usuario.email,
    ci: usuario.ci,
    nombres: usuario.nombres,
    apellido_paterno: usuario.apellidoPaterno,
    apellido_materno: usuario.apellidoMaterno,
    celular: usuario.celular,
    estado: usuario.estado,
    ultimo_acceso: usuario.ultimoAcceso,

    // Sucursal y ventanilla del usuario.
    sucursal: usuario.sucursal
      ? {
          id: usuario.sucursal.id,
          nombre: usuario.sucursal.nombre,
        }
      : null,
    ventanilla: usuario.ventanilla,

    // La relación usuario <-> unidad organizacional es N:N.
    // Se resuelve vía el endpoint /usuario-unidad-organizacional.
    unidades_organizacionales: [],

    // Responsables de auditoría
    responsable_creacion: usuario.usuario_creador?.username ?? null,

    responsable_actualizacion: usuario.usuario_actualizador?.username ?? null,

    responsable_eliminacion: usuario.usuario_eliminador?.username ?? null,

    // Fechas de auditoría
    fecha_creacion: usuario.createdAt ?? null,
    fecha_actualizacion: usuario.updatedAt ?? null,
  };
}