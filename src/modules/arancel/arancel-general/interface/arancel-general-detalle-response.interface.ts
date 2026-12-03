export interface ArancelGeneralDetalleResponse {
  id: string;
  arancel_general_id: string;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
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

  requisitos: ArancelRequisitoResponse[];

  relaciones_padre: ArancelDetalleRelacionResponse[];
  relaciones_hijo: ArancelDetalleRelacionResponse[];
}

export interface ArancelGeneralCompletoResponse {
  id: string;
  unidad_ejecutora_id: string;

  unidad_ejecutora: {
    nombre: string;
    codigo: string;
    tipo_arancel: {
      codigo: string;
      nombre: string;
      tipo: string;
      grupo: string;
    };
  };

  nombre: string;
  codigo: string;
  descripcion: string | null;
  estado: string;

  detalles: ArancelGeneralDetalleResponse[];
}

export interface ArancelRequisitoResponse {
  id: string;
  requisito_id: string;
  nombre: string;
  descripcion: string | null;
  orden: number;
  estado: string;
}

export interface ArancelDetalleRelacionResponse {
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
