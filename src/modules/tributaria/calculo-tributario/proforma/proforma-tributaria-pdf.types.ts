export interface CuentaBancariaProforma {
  banco: string;
  nro_cuenta: string;
  nombre_cuenta: string;
  tipo?: string;
}

export interface DatosProformaPdf {
  numero: string;
  titulo: string;
  fechaLiquidacion: string;
  numeroLiquidacion: string;
  fechaHecho: string;
  valorUfv: string;
  usuario: string;
  titular: {
    nombre: string;
    documento: string;
    domicilio: string;
  };
  bien: {
    area: string;
    tipo: string;
    direccion: string;
  };
  totalPagar: number;
  totalEnLetras: string;
  centavos: string;
  responsable: string;
  cuentaBancaria: CuentaBancariaProforma | null;
}
