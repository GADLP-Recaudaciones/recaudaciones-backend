/**
 * Módulo: Aranceles / ArancelDetalle
 * Archivo: arancel-detalle-relaciones.interface.ts
 */

export interface ArancelRelacionTarifaInterface {
  id: string;
  vigente_desde: string;
  vigente_hasta: string | null;
  monto: string;
  estado: string;
}

export interface ArancelRelacionDetalleInterface {
  id: string;
  nro_arancel: string;
  descripcion: string;
  grupo: string;
  monto_variable: boolean;
  monto: string | null;
  estado: string;
  tarifas: ArancelRelacionTarifaInterface[];
}

export interface ArancelDetalleRelacionInterface {
  id: string;
  tipo_relacion: string;
  estado: string;
  detalle: ArancelRelacionDetalleInterface;
}

export interface ArancelDetalleRelacionesResponse {
  id: string;
  nro_arancel: string;
  grupo: string;
  descripcion: string;
  monto_variable: boolean;
  monto: string | null;
  estado: string;

  _created_at: Date;
  _updated_at: Date | null;
  _deleted_at: Date | null;
  _user_created: string | null;
  _user_update: string | null;
  _user_delete: string | null;

  padres: ArancelDetalleRelacionInterface[];
  hijos: ArancelDetalleRelacionInterface[];

  requisitos: {
    requisito_id: string;
    codigo: string;
    descripcion: string;
    orden: number;
  }[];

  tarifas: ArancelRelacionTarifaInterface[];
}
