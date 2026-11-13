/**
 * Interfaz: EntregaResponse
 * Descripción:
 * Define los datos que se mostrarán al consultar una entrega.
 *
 * Desarrollado por: Missael Apaza
 */
export interface EntregaResponse {
  id: string;
  tramite_id: string;
  fecha_entrega: Date;
  nombre_receptor: string;
  ci_receptor: string | null;
  es_titular: boolean;
  poder_o_respaldo: string | null;
  entregado_por_id: string;
  observacion: string | null;
  estado: string;
}

export interface EntregaMessageResponse {
  message: string;
}
