export interface TramiteResponse {
  id: string;
  nro_tramite: string;
  gestion: number;
  correlativo: number;
  tipo_tramite_id: string;
  arancel_det_id: string | null;
  solicitante_natural_id: string | null;
  solicitante_juridica_id: string | null;
  cod_ci: string | null;
  nombre_solicitante: string;
  direccion: string | null;
  telefono: string | null;
  estado_tramite: string;
  fecha_ingreso: Date;
  fecha_cierre: Date | null;
  observaciones: string | null;
  tramite_padre_id: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface TramiteMessageResponse {
  message: string;
}
