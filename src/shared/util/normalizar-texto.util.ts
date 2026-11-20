/** Normaliza un texto de entrada a mayúsculas sin alterar null o undefined. */
export function normalizarTextoMayusculas(valor: string): string;
export function normalizarTextoMayusculas(
  valor: string | undefined,
): string | undefined;
export function normalizarTextoMayusculas(
  valor: string | null,
): string | null;
export function normalizarTextoMayusculas(
  valor: string | null | undefined,
): string | null | undefined;
export function normalizarTextoMayusculas(
  valor: string | null | undefined,
): string | null | undefined {
  return typeof valor === 'string' ? valor.toLocaleUpperCase('es-BO') : valor;
}
