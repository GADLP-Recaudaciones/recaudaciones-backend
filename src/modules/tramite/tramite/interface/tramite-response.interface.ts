export interface TramiteResponse {
  id: string;
  ingreso_tramite_id?: string;

  tipo_tramite_id: string;
  tipo_tramite: { id: string; nombre: string; grupo?: string } | null;
  tipo_tramite_grupo: string | null;

  fecha_ingreso: string;
  nro_tramite: string;

  persona_natural_id: string | null;
  persona_juridica_id: string | null;
  persona: string | null;

  titular: {
    tramite_persona_id: string;
    persona_natural_id: string | null;
    persona_juridica_id: string | null;
    nombre: string;
    documento: string | null;
  } | null;

  gestion: number;
  observaciones: string | null;
  estado_tramite: string;
  estado: string;
}

export interface TramiteMessageResponse {
  message: string;
}

/**
 * Detalle de una liquidación mostrado dentro del resumen por atención.
 * Es una versión compacta que sólo expone los campos necesarios para el acordeón.
 */
export interface AtencionLiquidacionDetalle {
  id: string;
  arancel_detalle_id: string;
  nro_arancel: string | null;
  descripcion: string | null;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
  codigo_certificado: string | null;
}

export interface AtencionLiquidacion {
  id: string;
  nro_liquidacion: string;
  fecha: string;
  monto_total: string;
  estado_liquidacion: string;
  estado: string;
  observacion: string | null;
  detalles: AtencionLiquidacionDetalle[];
}

export interface AtencionPago {
  id: string;
  monto: string;
  moneda: string;
  fecha: string;
  nro_comprobante: string | null;
  nro_transaccion: string | null;
  tipo_pago: string;
  estado_pago: string;
  fecha_confirmacion: string | null;
  nombre_pagador: string | null;
  documento_pagador: string | null;
  observacion: string | null;
  motivo_rechazo: string | null;
}

/**
 * Una atención agrupa un ingreso_tramite con su liquidación y los pagos
 * que le corresponden dentro del ciclo del trámite.
 */
export interface AtencionVutResumen {
  ingreso_tramite_id: string;
  fecha_ingreso: string;
  estado_ingreso: string;
  estado_atencion: 'PENDIENTE_LIQUIDACION' | 'EN_CURSO' | 'CONCLUIDA';
  servicio: {
    id: string;
    nro_arancel: string;
    descripcion: string;
    arancel_general: string | null;
  };
  liquidacion: AtencionLiquidacion | null;
  pagos: AtencionPago[];
  total_pagado: string;
  saldo: string;
}

export interface AtencionesVutResponse {
  tramite: TramiteResponse;
  atenciones: AtencionVutResumen[];
}