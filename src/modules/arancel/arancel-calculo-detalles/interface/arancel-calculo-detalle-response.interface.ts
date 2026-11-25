export interface ArancelCalculoDetalleResponse {
  id: string;
  arancel_calculo_id: string;

  desde: string;
  hasta: string | null;

  porcentaje_base: string;
  monto_base: string;
  porcentaje_excedente: string;

  orden: number;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelCalculoDetalleMessageResponse {
  message: string;
}
