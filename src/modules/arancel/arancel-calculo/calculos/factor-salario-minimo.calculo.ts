import { BadRequestException } from '@nestjs/common';
import {
  ArancelCalculoConfig,
  CalculoFactorSalarioMinimoConfig,
  ResultadoCalculo,
} from '../types/arancel-calculo-config.type';

export function calcularFactorSalarioMinimo(
  config: ArancelCalculoConfig,
  _input: Record<string, unknown>,
): ResultadoCalculo {
  const calculo = config.calculo as CalculoFactorSalarioMinimoConfig;

  const factor = Number(calculo.factor);
  const salarioMinimo = Number(calculo.salario_minimo);

  if (!Number.isFinite(factor) || factor < 0) {
    throw new BadRequestException('El factor del cálculo no es válido');
  }

  if (!Number.isFinite(salarioMinimo) || salarioMinimo < 0) {
    throw new BadRequestException('El salario mínimo no es válido');
  }

  const montoPagar = factor * salarioMinimo;

  return { monto_a_pagar: Number(montoPagar.toFixed(2)) };
}
