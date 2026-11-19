export function generarCodigo(nombre: string, tipo: string): string {
  const normalizar = (valor: string): string =>
    valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  return `${normalizar(nombre)}-${normalizar(tipo)}`;
}
