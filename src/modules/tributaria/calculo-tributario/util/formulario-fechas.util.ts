export function fechaLaPaz(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

export function sumarDias(fecha: string, dias: number): string {
  const resultado = new Date(`${fecha}T00:00:00.000Z`);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

export function diferenciaDias(inicio: string, fin: string): number {
  return Math.max(
    0,
    Math.floor(
      (Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) /
        86_400_000,
    ),
  );
}

export function sumarAnios(fecha: string, anios: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  // Replica DATE(año + n, mes, día) de Excel, incluido el desbordamiento de 29-feb.
  return new Date(Date.UTC(anio + anios, mes - 1, dia))
    .toISOString()
    .slice(0, 10);
}

export function fechaFormatoBoliviano(
  valor: string | Date | null | undefined,
): string {
  if (!valor) return '—';
  const fecha =
    typeof valor === 'string'
      ? valor.slice(0, 10)
      : valor.toISOString().slice(0, 10);
  const [anio, mes, dia] = fecha.split('-');
  return anio && mes && dia ? `${dia}-${mes}-${anio}` : '—';
}