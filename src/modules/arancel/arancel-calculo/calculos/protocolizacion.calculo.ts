import { BadRequestException } from '@nestjs/common';
import {
  ArancelCalculoConfig,
  CalculoProtocolizacionConfig,
  RangoEscalonado,
  ResultadoCalculo,
} from '../types/arancel-calculo-config.type';

export function calcularProtocolizacion(
  config: ArancelCalculoConfig,
  input: Record<string, unknown>,
): ResultadoCalculo {
  const calculo = config.calculo as CalculoProtocolizacionConfig;

  const campo = calculo.campo_input ?? 'monto_contrato';
  const montoContrato = Number(input?.[campo]);

  if (!Number.isFinite(montoContrato) || montoContrato < 0) {
    throw new BadRequestException(
      `El campo "${campo}" es obligatorio y debe ser numérico`,
    );
  }

  const rangos: RangoEscalonado[] = calculo.rangos ?? [];

  if (!Array.isArray(rangos) || rangos.length === 0) {
    throw new BadRequestException(
      'La configuración no tiene rangos de cálculo definidos',
    );
  }

  const ordenados = [...rangos].sort(
    (a, b) => Number(a.orden) - Number(b.orden),
  );

  const rango = ordenados.find((r) => {
    const desde = Number(r.desde);
    const hasta =
      r.hasta !== null && r.hasta !== undefined ? Number(r.hasta) : null;
    return montoContrato >= desde && (hasta === null || montoContrato <= hasta);
  });

  if (!rango) {
    throw new BadRequestException(
      'El monto del contrato no corresponde a ningún rango configurado',
    );
  }

  const desde = Number(rango.desde);
  const montoBase = Number(rango.monto_base);
  const porcentajeExcedente = Number(rango.porcentaje_excedente) / 100;
  const excedente = montoContrato - desde;
  const montoPagar = montoBase + excedente * porcentajeExcedente;

  return { monto_a_pagar: Number(montoPagar.toFixed(2)) };
}
