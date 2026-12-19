function numeroEnLetrasMenorMil(numero: number): string {
  const unidades = [
    '',
    'uno',
    'dos',
    'tres',
    'cuatro',
    'cinco',
    'seis',
    'siete',
    'ocho',
    'nueve',
  ];
  const especiales = [
    'diez',
    'once',
    'doce',
    'trece',
    'catorce',
    'quince',
    'dieciséis',
    'diecisiete',
    'dieciocho',
    'diecinueve',
    'veinte',
  ];
  const decenas = [
    '',
    '',
    'veinte',
    'treinta',
    'cuarenta',
    'cincuenta',
    'sesenta',
    'setenta',
    'ochenta',
    'noventa',
  ];
  const centenas = [
    '',
    'ciento',
    'doscientos',
    'trescientos',
    'cuatrocientos',
    'quinientos',
    'seiscientos',
    'setecientos',
    'ochocientos',
    'novecientos',
  ];
  if (numero === 0) return 'cero';
  if (numero === 100) return 'cien';
  if (numero <= 9) return unidades[numero];
  if (numero <= 20) return especiales[numero - 10];
  if (numero < 30) return `veinti${unidades[numero - 20]}`;
  if (numero < 100)
    return `${decenas[Math.floor(numero / 10)]}${numero % 10 ? ` y ${unidades[numero % 10]}` : ''}`;
  return `${centenas[Math.floor(numero / 100)]}${numero % 100 ? ` ${numeroEnLetrasMenorMil(numero % 100)}` : ''}`;
}

export function numeroEnLetras(numero: number): string {
  const entero = Math.floor(Math.abs(numero));
  if (entero < 1000) return numeroEnLetrasMenorMil(entero);
  if (entero < 1_000_000) {
    const miles = Math.floor(entero / 1000);
    return `${miles === 1 ? 'mil' : `${numeroEnLetrasMenorMil(miles)} mil`}${entero % 1000 ? ` ${numeroEnLetrasMenorMil(entero % 1000)}` : ''}`;
  }
  const millones = Math.floor(entero / 1_000_000);
  return `${millones === 1 ? 'un millón' : `${numeroEnLetras(millones)} millones`}${entero % 1_000_000 ? ` ${numeroEnLetras(entero % 1_000_000)}` : ''}`;
}