export interface PersonaProformaPdf {
  nombre: string;
  documento: string;
  domicilio: string;
}

export interface BienProformaPdf {
  area: string;
  tipo: string;
  direccion: string;
}

export interface DatosProformaPdf {
  numero: string; // Nro de trámite
  titulo: string; // "PROFORMA DE IMPUESTO..."
  fechaLiquidacion: string; // DD-MM-YYYY
  fechaHecho: string; // DD-MM-YYYY
  valorUfv: string;
  usuario: string;

  titular: PersonaProformaPdf;
  bien: BienProformaPdf;

  totalPagar: number;
  totalEnLetras: string;
  centavos: string;
  responsable: string;
}
