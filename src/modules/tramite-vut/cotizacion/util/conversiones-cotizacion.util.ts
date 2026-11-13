import { randomUUID } from 'crypto';
import { BadRequestException } from '@nestjs/common';

/**
 * Obtiene la fecha local en formato YYYY-MM-DD.
 */
export function obtenerFechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

/**
 * Genera el número único de cotización.
 */
export function generarNumeroCotizacion(fecha: Date): string {
  const gestion = fecha.getFullYear();
  const identificador = randomUUID().slice(0, 8).toUpperCase();

  return `COT-${gestion}-${identificador}`;
}

/**
 * Convierte un importe a centavos para evitar
 * errores de precisión en las operaciones monetarias.
 */
export function convertirACentavos(valor: number): number {
  if (!Number.isFinite(valor) || valor < 0) {
    throw new BadRequestException(
      'El importe debe ser un número mayor o igual a cero.',
    );
  }

  const centavos = Math.round(valor * 100);

  if (!Number.isSafeInteger(centavos)) {
    throw new BadRequestException(
      'El importe supera el rango numérico permitido.',
    );
  }

  return centavos;
}

/**
 * Convierte centavos a formato decimal con dos posiciones.
 */
export function convertirAImporte(centavos: number): string {
  if (!Number.isSafeInteger(centavos)) {
    throw new BadRequestException(
      'El importe supera el rango numérico permitido.',
    );
  }

  return (centavos / 100).toFixed(2);
}
