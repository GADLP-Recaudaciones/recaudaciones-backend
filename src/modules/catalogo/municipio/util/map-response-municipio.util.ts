import { CoordenadasMunicipio, Municipio } from '../entities/municipio.entity';
import { MunicipioResponse } from '../interface/municipio-response.interface';

export function mapearRespuesta(
  municipio: Municipio,
  coordenadas: CoordenadasMunicipio | null = municipio.coordenadas,
): MunicipioResponse {
  return {
    id: municipio.id,
    codigo_municipio: municipio.codigo_municipio,
    provincia_id: municipio.provincia_id,
    provincia_nombre: municipio.provincia?.nombre ?? '',
    departamento_id: municipio.provincia?.departamento_id ?? '',
    departamento_nombre: municipio.provincia?.departamento?.nombre ?? '',
    nombre: municipio.nombre,
    estado: municipio.estado ?? 'INACTIVO',
    coordenadas,
    _created_at: municipio.createdAt,
    _updated_at: municipio.updatedAt,
    _deleted_at: municipio.deletedAt,
    _user_created: municipio.usuario_creador?.username ?? null,
    _user_update: municipio.usuario_actualizador?.username ?? null,
    _user_delete: municipio.usuario_eliminador?.username ?? null,
  };
}
