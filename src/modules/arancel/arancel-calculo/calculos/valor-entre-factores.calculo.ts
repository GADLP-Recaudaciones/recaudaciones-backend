import { BadRequestException } from '@nestjs/common';
import {
  ArancelCalculoConfig,
  CalculoValorEntreFactoresConfig,
  ResultadoCalculo,
} from '../types/arancel-calculo-config.type';

export function calcularValorEntreFactores(
  config: ArancelCalculoConfig,
  input: Record<string, unknown>,
): ResultadoCalculo {
  const calculo = config.calculo as CalculoValorEntreFactoresConfig;

  const campo = calculo.campo_input ?? 'valor_input_usuario';
  const valor = Number(input?.[campo]);

  if (!Number.isFinite(valor)) {
    throw new BadRequestException(
      `El campo "${campo}" es obligatorio y debe ser numérico`,
    );
  }

  const tramo = calculo.tramo;

  if (!tramo || typeof tramo.desde !== 'number') {
    throw new BadRequestException('El tramo configurado no es válido');
  }

  const desde = Number(tramo.desde);
  const hasta =
    tramo.hasta !== null && tramo.hasta !== undefined
      ? Number(tramo.hasta)
      : null;

  if (valor < desde || (hasta !== null && valor > hasta)) {
    throw new BadRequestException(
      `El valor ingresado (${valor}) no está entre ${desde} y ${hasta ?? '∞'}`,
    );
  }

  // El valor Z se acepta tal cual como monto a pagar.
  return { monto_a_pagar: Number(valor.toFixed(2)) };
}
