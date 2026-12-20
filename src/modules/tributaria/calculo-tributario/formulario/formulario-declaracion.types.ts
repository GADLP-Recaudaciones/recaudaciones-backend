export interface DatosFormularioDeclaracionPdf {
  nroTramite: string;
  tipoTramite: string;
  transmisionId: string;
  fechaLiquidacion: string;
  tipoTransmision: string;
  nombreBeneficiario: string;
  domicilioBeneficiario: string;
  documentoBeneficiario: string;
  telefonoBeneficiario: string;
  beneficiarioNatural: boolean;
  usuarioGenerador: string;
  cedentes: { nombre: string; domicilio: string; participacion: string }[];
  adquirentes: { nombre: string; domicilio: string; participacion: string }[];
  esInmueble: boolean;
  inmueble: {
    zona: string;
    localidad: string;
    tipo: string;
    direccion: string;
    folioReal: string;
    fechaTransmision: string;
    superficieTotal: string;
    superficieTransferida: string;
  };
  mueble: {
    tipoBien: string;
    numeroMueble: string;
    descripcion: string;
    matricula: string;
    marca: string;
    modelo: string;
    anio: string;
    placa: string;
    eslora: string;
    materialConstruccion: string;
    potenciaMotor: string;
    cilindrada: string;
    procedencia: string;
    fechaTransmision: string;
    tipoCasco: string;
    tipoVehiculo: string;
  };
  alicuota: number;
  baseDeclarada: number;
  baseActualizada: number;
  impuestoDeterminado: number;
  exencion: number;
  pagosCuenta: number;
  tributoOmitido: number;
  otrosAccesorios: number;
  intereses: number;
  multa: number;
  deudaUfv: number;
  totalPagar: number;
  observaciones: string;
}

export interface RecursosFormularioPdf {
  logo: Buffer;
  escudo: Buffer;
  qr: Buffer;
  fechaImpresion: string;
}