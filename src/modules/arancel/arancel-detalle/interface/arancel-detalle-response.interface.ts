export interface ArancelDetalleResponse {
  id: string;
  arancel_general_id: string;
  arancel_general: string;
  unidad_ejecutora_id: string;
  unidad_ejecutora: string;
  padre_id: string | null;
  padre: {
    id: string;
    nro_arancel: string;
    descripcion: string;
  } | null;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
  monto_variable: boolean;
  monto: string | null;
  estado: string;
  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;
  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelDetalleMessageResponse {
  message: string;
}

export interface ArancelDetalleIdResponse {
  id: string;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
  monto_variable: boolean;
  monto: string | null;
  estado: string;
  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;
  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
  padre_id: string | null;
  padre: {
    id: string;
    nro_arancel: string;
    descripcion: string;
  } | null;
  requisitos: {
    requisito_id: string;
    codigo: string;
    descripcion: string;
    orden: number;
  }[];

  tarifas: {
    id: string;
    vigente_desde: string;
    vigente_hasta: string | null;
    monto: string;
    estado: string;
  }[];
}

export interface ArancelDetalleMessageResponse {
  message: string;
}
