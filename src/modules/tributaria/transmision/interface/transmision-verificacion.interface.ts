export interface VerificacionFormularioResponse {
  mensaje: string;
  tipoFormulario: 'FORMULARIO 01' | 'FORMULARIO 02';
  titulo: string;
  fechaLiquidacion: string | null;
  numeroTramite: string;
  beneficiario: string;
  ci: string;
  telefono: string;

  // Información tributaria
  fechaHechoGenerador: string | null;
  baseImponibleDocumental: string | null;
  baseImponibleDeclarada: string | null;
  ufvActual: string | null;
  ufvHechoGenerador: string | null;
  superficieTransferencia: string | null;
  estadoTransmision: string | null;
  observaciones: string | null;

  // Bien
  bien: {
    tipo: 'INMUEBLE' | 'MUEBLE';
    // Inmueble
    numeroInmueble?: string | null;
    codigoCatastral?: string | null;
    superficieTotal?: string | null;
    superficieTransferida?: string | null;
    folioReal?: string | null;
    direccion?: string | null;
    localidad?: string | null;
    zona?: string | null;
    ambito?: string | null;
    tipoInmueble?: string | null;
    valorCatastral?: string | null;
    gestionCatastro?: number | null;
    // Mueble
    numeroMueble?: string | null;
    tipoBien?: string | null;
    descripcionMueble?: string | null;
    matricula?: string | null;
    placa?: string | null;
    marca?: string | null;
    modelo?: string | null;
    anio?: number | null;
    valorMueble?: string | null;
  };

  // Pago
  pago: {
    monto: string;
    moneda: string;
    fecha: string;
    referenciaPago: string;
    nroComprobante: string | null;
    nroTransaccion: string | null;
    tipoPago: string;
    estadoPago: string;
    fechaConfirmacion: string | null;
    nombrePagador: string | null;
  } | null;

  // Actuantes
  actuantes: Array<{
    rol: string;
    nombre: string;
    documento: string;
    participacion: string;
    parentesco: string | null;
  }>;
}
