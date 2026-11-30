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

/**
 * Nodo de la jerarquía de unidades organizacionales.
 * Usado por GET /unidad-organizacional/arbol.
 */
export interface UnidadOrganizacionalArbolResponse {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  gestion: string;
  unidad_superior_id: string | null;
  hijos: UnidadOrganizacionalArbolResponse[];
}

export interface UnidadOrganizacionalMessageResponse {
  message: string;
}