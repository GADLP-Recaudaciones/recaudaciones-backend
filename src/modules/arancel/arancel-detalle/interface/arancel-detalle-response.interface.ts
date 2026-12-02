export interface ArancelDetalleRelacionItem {
  id: string;
  nro_arancel: string;
  descripcion: string;
  tipo_relacion: string;
}

export interface ArancelDetalleResponse {
  id: string;
  arancel_general_id: string;
  arancel_general: string;
  unidad_ejecutora_id: string;
  unidad_ejecutora: string;

  nro_arancel: string;
  grupo: string;
  descripcion: string;

  monto_variable: boolean;
  monto: string | null;

  estado: string;

  padres: ArancelDetalleRelacionItem[];
  hijos: ArancelDetalleRelacionItem[];

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;
}

export interface ArancelDetalleIdResponse {
  id: string;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
  monto_variable: boolean;
  monto: string | null;
  estado: string;

  padres: ArancelDetalleRelacionItem[];
  hijos: ArancelDetalleRelacionItem[];

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;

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

export interface ArancelDetalleRelacionCompleta {
  id: string;
  tipo_relacion: string;
  estado: string;

  detalle: {
    id: string;
    nro_arancel: string;
    descripcion: string;
    grupo: string;
    monto_variable: boolean;
    monto: string | null;
    estado: string;

    tarifas: {
      id: string;
      vigente_desde: string;
      vigente_hasta: string | null;
      monto: string;
      estado: string;
    }[];
  };
}
