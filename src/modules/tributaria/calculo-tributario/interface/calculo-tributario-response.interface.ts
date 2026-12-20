/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: calculo-tributario-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface CalculoTributarioResponse {
  id: string;
  transmision_id: string;
  nro_tramite?: string | null;
  persona_nombre?: string | null;
  tipo_tramite_nombre?: string | null;
  subtipo_tramite_nombre?: string | null;
  alicuota_id: string;
  subtipo_tramite_id: string;
  usuario_id: string;
  version_formula: string;
  parametros_aplicados: Record<string, unknown>;
  base_imponible: string;
  alicuota_aplicada: string;
  tributo_omitido: string;
  interes_aplicado: string;
  intereses: string;
  multa: string;
  exencion: string;
  pago_a_cuenta: string;
  deuda_tributaria: string;
  total_pagar: string;
  dias_mora: number;
  fecha_limite_pago: string;
  fecha_calculo: Date;
  estado_transmision: 'NORMAL' | 'EXENCION';
  vigente: boolean;
  estado: string;
  puede_pagar?: boolean;
  recargos_pendientes?: boolean;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface CalculoTributarioPreviewResponse {
  transmision_id: string;
  alicuota_id: string;
  subtipo_tramite_id: string;
  version_formula: string;
  parametros_aplicados: Record<string, unknown>;
  base_imponible: string;
  alicuota_aplicada: string;
  tributo_omitido: string;
  interes_aplicado: string;
  intereses: string;
  multa: string;
  exencion: string;
  pago_a_cuenta: string;
  deuda_tributaria: string;
  total_pagar: string;
  dias_mora: number;
  fecha_limite_pago: string;
  estado_transmision: 'NORMAL' | 'EXENCION';
  vigente: boolean;
  estado: string;
  puede_pagar: boolean;
  recargos_pendientes: boolean;
}

export interface SimulacionCalculoTributarioResponse {
  tipo_tramite_id: string;
  alicuota_id: string;
  version_formula: string;
  parametros_aplicados: Record<string, unknown>;
  base_imponible: string;
  base_actualizada: string;
  mantenimiento_valor: string;
  tributo_actualizado: string;
  alicuota_aplicada: string;
  tributo_omitido: string;
  interes_aplicado: string;
  intereses_4: string;
  intereses_6: string;
  intereses_10: string;
  intereses: string;
  multa: string;
  multa_ufv: string;
  sancion_conducta: string;
  exencion: string;
  pago_a_cuenta: string;
  total_bruto: string;
  deuda_tributaria: string;
  total_pagar: string;
  dias_mora: number;
  fecha_limite_pago: string;
  vigente: boolean;
  puede_pagar: boolean;
  recargos_pendientes: boolean;
}

export interface CalculoTributarioCreateResponse {
  message: string;
  id: string;
}

export interface CalculoTributarioMessageResponse {
  message: string;
}
