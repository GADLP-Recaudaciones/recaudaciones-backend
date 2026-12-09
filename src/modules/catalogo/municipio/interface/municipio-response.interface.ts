import type { CoordenadasMunicipio } from '../entities/municipio.entity';

export interface ProvinciaMunicipioOpcion {
  id: string;
  codigo_provincia: string;
  codigo_departamento: string;
  nombre: string;
  departamento_id: string;
  departamento_nombre: string;
}

export interface MunicipioResponse {
  id: string;
  codigo_municipio: string;
  provincia_id: string;
  provincia_nombre: string;
  departamento_id: string;
  departamento_nombre: string;
  nombre: string;
  estado: string;
  coordenadas: CoordenadasMunicipio | null;
  _created_at: Date | null;
  _updated_at: Date | null;
  _deleted_at: Date | null;
  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface MunicipioMessageResponse {
  message: string;
}