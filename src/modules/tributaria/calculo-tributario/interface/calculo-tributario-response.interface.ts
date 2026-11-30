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
  vigente: boolean;
  estado: string;
  puede_pagar?: boolean;
  recargos_pendientes?: boolean;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
}

export interface CalculoTributarioCreateResponse {
  message: string;
  id: string;
}

export interface CalculoTributarioMessageResponse {
  message: string;
}
