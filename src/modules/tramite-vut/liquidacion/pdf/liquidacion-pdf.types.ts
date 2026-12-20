export interface PersonaLiquidacionPdf {
  nombre: string;
  documento: string;
}

export interface DetalleLiquidacionPdf {
  nro_arancel: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: string;
  sub_total: string;
}

export interface DatosLiquidacionPdf {
  numero: string;
  fecha: string; // YYYY-MM-DD
  numeroCuenta: string;
  nombreCuenta: string;
  nroTramite: string;
  titulares: PersonaLiquidacionPdf[];
  representantes: PersonaLiquidacionPdf[];
  detalles: DetalleLiquidacionPdf[];
  montoTotal: string;
  responsable: string;
}
