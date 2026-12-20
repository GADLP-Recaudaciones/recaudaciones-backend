export function monto2(valor: number): string {
  return (Math.round((valor + Number.EPSILON) * 100) / 100).toFixed(2);
}

export function enteroExcel(valor: number): number {
  return Math.floor(valor + 0.5);
}

export function interesCompuesto(
  base: number,
  tasaAnual: number,
  dias: number,
): number {
  if (dias <= 0) return 0;
  const factor =
    Math.round(((1 + tasaAnual / 360) ** dias - 1) * 100_000) / 100_000;
  return base * factor;
}

export function formatearDinero(valor: number): string {
  return new Intl.NumberFormat('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(valor) ? valor : 0);
}