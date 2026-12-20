import { Injectable } from '@nestjs/common';
import { DatosProformaPdf } from './proforma-tributaria-pdf.types';

@Injectable()
export class ProformaHtmlBuilder {
  construir(datos: DatosProformaPdf): string {
    const escapar = (valor: string | number | null | undefined) =>
      String(valor ?? '—')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    const nro = escapar(datos.numero);
    const detalleBien = `<p><b>Área:</b> ${escapar(datos.bien.area)}</p><p><b>Tipo de bien:</b> ${escapar(datos.bien.tipo)}</p><p><b>Dirección del bien:</b> ${escapar(datos.bien.direccion)}</p>`;
    const total = datos.totalPagar;
    const copia = (rotulo: string) => `<article class="copia">
      <header><h1>Gobierno Autónomo Departamental de La Paz</h1><p>Dirección Especial de Finanzas · Ventanilla Única de Trámites</p><h2>${escapar(datos.titulo)}</h2><h2>N.º ${nro}</h2><p>Al ${escapar(datos.fechaLiquidacion)} · Cotización UFV: ${escapar(datos.valorUfv)}</p><small>Usuario: ${escapar(datos.usuario ?? '—')} · ${rotulo}</small></header>
      <section><p><b>Nombre del contribuyente o razón social:</b> ${escapar(datos.titular.nombre)}</p><p><b>CI o NIT:</b> ${escapar(datos.titular.documento)}</p><p><b>Domicilio del contribuyente:</b> ${escapar(datos.titular.domicilio)}</p></section>
      <section>${detalleBien}</section>
      <h3>Detalle deuda</h3><p class="total"><b>Total a pagar Bolivianos:</b><b>${escapar(new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(total))}</b></p>
      <p><b>Son:</b> ${escapar(datos.totalEnLetras)} ${escapar(datos.centavos)}/100 Bolivianos</p>
      <p class="nota"><b>Nota.-</b> Esta proforma debe ser cancelada dentro del plazo establecido en el Banco Unión. Vencido el plazo, el monto deberá ser recalculado.</p>
      <p class="nota">Esta proforma no tiene validez para trámites en Derechos Reales ni en Notarías de Fe Pública.</p>
      <footer>Hecho generador: ${escapar(datos.fechaHecho)} · Generado el ${escapar(new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/La_Paz' }).format(new Date()))}</footer>
    </article>`;

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proforma ${nro}</title><style>
      *{box-sizing:border-box}body{margin:0;padding:22px;font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff}.hoja{display:grid;grid-template-columns:1fr 1fr;gap:34px;max-width:1100px;margin:0 auto}.copia{padding:8px 18px 18px;min-height:650px;font-size:14px;page-break-inside:avoid}.copia+ .copia{border-left:1px dashed #999;padding-left:28px}header{text-align:center;border-bottom:1px solid #999;padding-bottom:12px;margin-bottom:16px}header h1{font-size:16px;text-transform:uppercase;margin:3px}header h2{font-size:17px;margin:5px}header p{margin:5px}header small{display:block;text-align:right;font-size:10px}section{border-bottom:1px solid #999;padding:8px 0;margin-bottom:10px}section p{margin:7px 0}h3{text-align:center;font-size:14px;margin:16px 0 12px}.total{display:flex;justify-content:space-between;gap:12px}.nota{font-weight:700;margin-top:14px;line-height:1.25}footer{text-align:right;font-size:10px;margin-top:18px}.acciones{max-width:1100px;margin:0 auto 16px;text-align:right}.acciones button{padding:10px 20px;background:#174f68;color:white;border:0;border-radius:5px;font-weight:700;cursor:pointer}@media print{@page{size:A4 landscape;margin:10mm}body{padding:0}.hoja{max-width:none;gap:0}.copia{min-height:0;height:185mm;padding:4mm 8mm}.copia+.copia{padding-left:10mm}.acciones{display:none}}@media(max-width:700px){.hoja{grid-template-columns:1fr}.copia+.copia{border-left:0;border-top:1px dashed #999;padding:20px 18px}.copia{min-height:0}}
    </style></head><body><div class="acciones"><button onclick="window.print()" type="button">Imprimir proforma</button></div><main class="hoja">${copia('ORIGINAL')}${copia('COPIA')}</main></body></html>`;
  }
}