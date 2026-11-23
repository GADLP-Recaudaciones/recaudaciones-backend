import { UnidadOrganizacional } from '../entities/unidad-organizacional.entity';
import { UnidadOrganizacionalResponse } from '../interface/unidad-organizacional-response.interface';

export function mapearRespuesta(
  unidad: UnidadOrganizacional,
): UnidadOrganizacionalResponse {
  return {
    id: unidad.id,
    codigo: unidad.codigo,
    nombre: unidad.nombre,
    tipo: unidad.tipo,
    gestion: unidad.gestion,
    unidad_superior_id: unidad.unidad_superior?.id ?? null,
    unidad_superior: unidad.unidad_superior
      ? {
          id: unidad.unidad_superior.id,
          codigo: unidad.unidad_superior.codigo,
          nombre: unidad.unidad_superior.nombre,
        }
      : null,
    estado: unidad.estado,
    responsable_creacion: unidad.usuario_creador?.username ?? null,
    responsable_actualizacion: unidad.usuario_actualizador?.username ?? null,
    fecha_creacion: unidad.createdAt ? unidad.createdAt.toISOString() : null,
    fecha_actualizacion: unidad.updatedAt
      ? unidad.updatedAt.toISOString()
      : null,
  };
}