export type TipoCalculo =
  | 'PROTOCOLIZACION'
  | 'PORCENTAJE_INGRESOS'
  | 'FACTOR_SALARIO_MINIMO'
  | 'VALOR_ENTRE_FACTORES';

export interface RangoEscalonado {
  desde: number;
  hasta: number | null;
  orden: number;
  monto_base: number;
  porcentaje_base: number;
  porcentaje_excedente: number;
}

export interface TramoValor {
  desde: number;
  hasta: number | null;
}

export interface CalculoProtocolizacionConfig {
  campo_input: string;
  rangos: RangoEscalonado[];
}

export interface CalculoPorcentajeIngresosConfig {
  campo_input: string;
  porcentaje: number;
}

export interface CalculoFactorSalarioMinimoConfig {
  factor: number;
  salario_minimo: number;
}

export interface CalculoValorEntreFactoresConfig {
  campo_input: string;
  tramo: TramoValor;
}

export type CalculoConfig =
  | CalculoProtocolizacionConfig
  | CalculoPorcentajeIngresosConfig
  | CalculoFactorSalarioMinimoConfig
  | CalculoValorEntreFactoresConfig;

export interface ArancelCalculoConfig {
  TIPO: TipoCalculo;
  tipo: 'sistema' | 'usuario';
  calculo: CalculoConfig;
  version: number;
}

export interface ResultadoCalculo {
  monto_a_pagar: number;
}
