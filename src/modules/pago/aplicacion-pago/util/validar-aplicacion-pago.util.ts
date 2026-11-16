/**
 * Módulo: Trámite - Aplicación de Pago
 * Archivo: validar-aplicacion-pago.util.ts
 * Descripción:
 * Contiene validaciones de negocio para la aplicación de pagos.
 *
 * Desarrollado por: Missael Apaza
 */

import { BadRequestException } from '@nestjs/common';

interface DestinoAplicacionPago {
  liquidacion_id?: string | null;
  calculo_id?: string | null;
}

export function validarDestinoAplicacionPago(
  datos: DestinoAplicacionPago,
): void {
  const tieneLiquidacion = !!datos.liquidacion_id;
  const tieneCalculo = !!datos.calculo_id;

  if (tieneLiquidacion === tieneCalculo) {
    throw new BadRequestException(
      'Debe especificar exactamente un destino: liquidación o cálculo tributario.',
    );
  }
}

export function convertirAImporte(centavos: number): string {
  if (!Number.isSafeInteger(centavos) || centavos <= 0) {
    throw new BadRequestException('El importe debe ser mayor a cero.');
  }

  return (centavos / 100).toFixed(2);
}

export function convertirACentavos(monto: string | number): number {
  const valor = Number(monto);

  if (!Number.isFinite(valor) || valor <= 0) {
    throw new BadRequestException('El monto debe ser mayor a cero.');
  }

  const centavos = Math.round(valor * 100);

  if (!Number.isSafeInteger(centavos)) {
    throw new BadRequestException('El monto supera el rango permitido.');
  }

  return centavos;
}
