export interface ArancelCalculoResponse {
  id: string;
  arancel_detalle_id: string;
  nombre: string;
  vigencia_desde: Date;
  vigencia_hasta: Date | null;
  origen_calculo: string;
  tipo_calculo: string;
  configuracion: Record<string, any>;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelCalculoMessageResponse {
  message: string;
}

export interface TieneConfiguracionResponse {
  permite_calculo: boolean;
  tipo_calculo?: string;
  campo_input?: string;
  etiqueta_campo?: string;
}
