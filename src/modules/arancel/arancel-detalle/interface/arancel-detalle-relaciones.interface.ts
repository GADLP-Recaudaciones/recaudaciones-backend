export interface ArancelDetalleRelacionesResponse {
  id: string;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
  codigo_anterior: string | null;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;

  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;

  padres: {
    id: string;
    tipo_relacion: string;
    estado: string;
    detalle: {
      id: string;
      nro_arancel: string;
      descripcion: string;
      grupo: string;
      codigo_anterior: string | null;
      estado: string;
      tarifas: {
        id: string;
        vigente_desde: string;
        vigente_hasta: string | null;
        monto: string;
        tipo: string;
        descripcion: string | null;
        tipo_moneda: string;
        estado: string;
      }[];
    };
  }[];

  hijos: {
    id: string;
    tipo_relacion: string;
    estado: string;
    detalle: {
      id: string;
      nro_arancel: string;
      descripcion: string;
      grupo: string;
      codigo_anterior: string | null;
      estado: string;
      tarifas: {
        id: string;
        vigente_desde: string;
        vigente_hasta: string | null;
        monto: string;
        tipo: string;
        descripcion: string | null;
        tipo_moneda: string;
        estado: string;
      }[];
    };
  }[];

  requisitos: {
    id: string;
    requisito_id: string;
    codigo: string;
    nombre: string;
    descripcion: string;
    orden: number;
    estado: string;
  }[];

  tarifas: {
    id: string;
    vigente_desde: string;
    vigente_hasta: string | null;
    monto: string;
    tipo: string;
    descripcion: string | null;
    tipo_moneda: string;
    estado: string;
  }[];
}
