export interface TramiteResponse {
  id: string;
  ingreso_tramite_id?: string;
  tipo_tramite_id: string;
  tipo_tramite: { id: string; nombre: string } | null;
  fecha_ingreso: string;
  nro_tramite: string;
  persona_natural_id: string | null;
  persona_juridica_id: string | null;
  persona: string | null;
  gestion: number;
  observaciones: string | null;
  estado_tramite: string;
  estado: string;
}

export interface TramiteMessageResponse {
  message: string;
}
