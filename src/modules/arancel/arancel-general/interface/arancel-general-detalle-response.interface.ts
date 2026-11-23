export interface ArancelGeneralDetalleResponse {
  id: string;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
  monto_variable: boolean;
  monto: string | null;
  estado: string;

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

  tarifas: {
    vigente_desde: string;
    vigente_hasta: string | null;
    monto: string;
    estado: string;
  }[];
}

export interface ArancelGeneralCompletoResponse {
  id: string;
  nombre: string;
  codigo: string;
  descripcion: string | null;
  estado: string;

  detalles: ArancelGeneralDetalleResponse[];
}
