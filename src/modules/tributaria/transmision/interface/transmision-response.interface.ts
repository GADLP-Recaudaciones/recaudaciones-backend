/**
 * Módulo: Tributaria - Transmisión
 * Archivo: transmision-response.interface.ts
 * Descripción:
 * Define las estructuras de respuesta del módulo.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
export interface TransmisionResponse {
  id: string;
  tramite_id: string;
  subtipo_tramite_id: string;
  subtipo_tramite_nombre: string | null;
  inmueble_id: string | null;
  mueble_id: string | null;
  fecha_hecho_generador: string | null;
  fecha_liquidacion: string | null;
  superficie_trans: string | null;
  base_imponible_doc: string | null;
  base_imponible_dec: string | null;
  ufv_actual: string | null;
  ufv_hecho_generador: string | null;
  estado_transmision: string;
  archivo_pdf: string | null;
  observaciones: string | null;
  estado: string;
  responsable_creacion: string | null;
  responsable_actualizacion: string | null;
  fecha_creacion: Date | null;
  fecha_actualizacion: Date | null;
  tipo_tramite_id?: string | null;
  nro_tramite?: string | null;
  fecha_ingreso?: string | null;
  persona_natural_id?: string | null;
  persona_juridica_id?: string | null;
  persona_nombre?: string | null;
  persona_documento?: string | null;
  tipo_tramite_nombre?: string | null;
  estado_tramite: string;
  estado_pago?: string | null;
  bien_descripcion?: string | null;
  inmueble_datos?: {
    numero_inmueble: string;
    municipio_id: string | null;
    municipio_nombre?: string | null;
    provincia_id: string | null;
    provincia_nombre?: string | null;
    codigo_catastral: string | null;
    folio_real: string | null;
    direccion: string;
    latitud: string | null;
    longitud: string | null;
    superficie_transferida: string | null;
    localidad: string | null;
    zona: string | null;
    superficie_total: string;
    tipo_inmueble: string | null;
    valor_catastral: string | null;
    unidad_medida: string | null;
    ambito: string | null;
    gestion_catastro: number;
  } | null;
  mueble_datos?: {
    numero_mueble: string;
    tipo_bien: string;
    descripcion: string;
    matricula: string | null;
    marca: string | null;
    modelo: string | null;
    anio: number | null;
    placa: string | null;
    valor: string | null;
    detalle: Record<string, unknown> | null;
    eslora: string | null;
    material_construccion: string | null;
    potencia_motor: string | null;
    cilindrada: string | null;
    procedencia: string | null;
  } | null;
}

export interface TransmisionCreateResponse {
  message: string;
  id: string;
}

export interface AtencionTributariaCreateResponse {
  message: string;
  tramite_id: string;
  transmision_id: string;
  nro_tramite: string;
  estado_tramite: string;
}

export interface TransmisionMessageResponse {
  message: string;
}
