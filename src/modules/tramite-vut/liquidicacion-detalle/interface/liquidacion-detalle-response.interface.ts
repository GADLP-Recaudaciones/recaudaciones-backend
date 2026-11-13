export interface LiquidacionDetalleResponse {
  id: string;

  liquidacion_id: string;
  liquidacion_nro: string | null;

  arancel_det_id: string;

  tarifa_id: string;

  cantidad: number;
  precio_unitario: string;
  subtotal: string;

  nro_extracto: string | null;
  codigo_certificado: string | null;
  codigo_resolucion: string | null;
  rango_vendidos: string | null;
  descripcion_aplicada: string;

  estado: string;

  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  responsable_eliminacion: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface LiquidacionDetalleMessageResponse {
  message: string;
}

export interface DetalleLiquidacionPreparado {
  arancel_det_id: string;
  tarifa_id: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  nro_extracto: string | null;
  codigo_certificado: string | null;
  codigo_resolucion: string | null;
  rango_vendidos: string | null;
  descripcion_aplicada: string;
}
