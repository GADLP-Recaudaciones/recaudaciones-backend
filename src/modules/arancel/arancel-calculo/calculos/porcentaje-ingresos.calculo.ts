import { BadRequestException } from '@nestjs/common';
import {
  ArancelCalculoConfig,
  CalculoPorcentajeIngresosConfig,
  ResultadoCalculo,
} from '../types/arancel-calculo-config.type';

export function calcularPorcentajeIngresos(
  config: ArancelCalculoConfig,
  input: Record<string, unknown>,
): ResultadoCalculo {
  const calculo = config.calculo as CalculoPorcentajeIngresosConfig;

  const campo = calculo.campo_input ?? 'ingresos_estados_financieros';
  const base = Number(input?.[campo]);
  const porcentaje = Number(calculo.porcentaje);

  if (!Number.isFinite(base) || base < 0) {
    throw new BadRequestException(
      `El campo "${campo}" es obligatorio y debe ser numérico`,
    );
  }

  if (!Number.isFinite(porcentaje) || porcentaje < 0) {
    throw new BadRequestException('El porcentaje del cálculo no es válido');
  }

  const montoPagar = (base * porcentaje) / 100;

  return { monto_a_pagar: Number(montoPagar.toFixed(2)) };
}
