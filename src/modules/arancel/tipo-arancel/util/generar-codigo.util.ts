export function generarCodigo(
  nombre: string,
  tipo: string,
  grupo: string,
): string {
  const normalizar = (valor: string) =>
    valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');

  return `${normalizar(nombre)}-${normalizar(tipo)}-${normalizar(grupo)}`;
}
