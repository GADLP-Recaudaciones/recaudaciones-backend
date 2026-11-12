export interface CotizacionDetalleResponse {
  id: string;
  arancel_det_id: string;
  tarifa_id: string;
  descripcion_aplicada: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
}

export interface DetalleCotizacionPreparado {
  arancel_det_id: string;
  tarifa_id: string;
  descripcion_aplicada: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
}

export interface CotizacionDetallePreparado {
  arancel_det_id: string;
  tarifa_id: string;
  descripcion_aplicada: string;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
}
