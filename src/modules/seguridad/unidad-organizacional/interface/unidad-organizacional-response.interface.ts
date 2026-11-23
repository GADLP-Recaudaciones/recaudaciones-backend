export interface UnidadSuperiorResponse {
  id: string;
  codigo: string;
  nombre: string;
}

export interface UnidadOrganizacionalResponse {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  gestion: string;
  unidad_superior_id: string | null;
  unidad_superior: UnidadSuperiorResponse | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  fecha_creacion: string | null;
  fecha_actualizacion: string | null;
}

export interface UnidadOrganizacionalMessageResponse {
  message: string;
}