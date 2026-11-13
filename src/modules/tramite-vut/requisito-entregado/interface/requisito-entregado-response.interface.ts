export interface RequisitoEntregadoResponse {
  id: string;
  tramite_id: string;
  arancel_requisito_id: string;
  entregado: boolean;
  observacion: string | null;
  verificado_por: string | null;
  fecha_verificacion: Date | null;
  estado: string;
  responsable_verificacion: string | null;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface RequisitoEntregadoMessageResponse {
  message: string;
}
