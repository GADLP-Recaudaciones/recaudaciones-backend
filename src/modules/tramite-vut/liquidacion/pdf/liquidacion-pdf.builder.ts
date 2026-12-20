import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as path from 'path';
import * as fs from 'fs';
import {
  DatosLiquidacionPdf,
  PersonaLiquidacionPdf,
} from './liquidacion-pdf.types';

interface ImagenAbierta {
  width: number;
  height: number;
}

type TipoCopia = 'ORIGINAL' | 'COPIA';

// Paleta mínima, pensada para imprimir (una tinta + grises, sin rellenos)
const C = {
  tinta: '#153b52',
  texto: '#1f1f1f',
  gris: '#5f6f7a',
};

@Injectable()
export class LiquidacionPdfBuilder {
  private readonly rutaLogo = path.join(
    process.cwd(),
    'src',
    'assets',
    'logo-gadlp.png',
  );

  private readonly rutaLogoSimple = path.join(
    process.cwd(),
    'src',
    'assets',
    'logo-simple.png',
  );

  async construir(datos: DatosLiquidacionPdf): Promise<Buffer> {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 20, bottom: 20, left: 20, right: 20 },
      autoFirstPage: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const altoPagina = doc.page.height;
      const mitad = altoPagina / 2;
      const xIzq = doc.page.margins.left;
      const xDer = doc.page.width - doc.page.margins.right;

      this.dibujarMarcaDeAgua(doc);

      this.dibujarCopia(doc, datos, doc.page.margins.top, mitad, 'ORIGINAL');

      // Línea segmentada separadora
      doc
        .moveTo(xIzq, mitad)
        .lineTo(xDer, mitad)
        .dash(3, { space: 3 })
        .strokeColor(C.gris)
        .lineWidth(0.6)
        .stroke();
      doc.undash();

      this.dibujarCopia(
        doc,
        datos,
        mitad,
        altoPagina - doc.page.margins.bottom,
        'COPIA',
      );

      doc.end();
    });

    return buffer;
  }

  private dibujarCopia(
    doc: PDFKit.PDFDocument,
    datos: DatosLiquidacionPdf,
    yInicio: number,
    yFin: number,
    tipoCopia: TipoCopia,
  ) {
    const xIzq = doc.page.margins.left;
    const xDer = doc.page.width - doc.page.margins.right;
    const anchoUtil = xDer - xIzq;
    let y = yInicio + (tipoCopia === 'COPIA' ? 10 : 3);

    // ── Logo ──
    this.dibujarLogoSimple(doc, xIzq, y - 2, 44);

    // ── Encabezado ──
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(C.tinta)
      .text('GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ', xIzq, y, {
        width: anchoUtil,
        align: 'center',
      });
    y += 10;

    doc
      .font('Helvetica')
      .fontSize(6)
      .fillColor(C.gris)
      .text(
        'DIRECCIÓN ESPECIAL DE FINANZAS · VENTANILLA ÚNICA DE TRÁMITES',
        xIzq,
        y,
        { width: anchoUtil, align: 'center' },
      );
    y += 10;

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor(C.tinta)
      .text('LIQUIDACIÓN DE ARANCELES', xIzq, y, {
        width: anchoUtil,
        align: 'center',
      });
    y += 13;

    doc
      .moveTo(xIzq, y)
      .lineTo(xDer, y)
      .lineWidth(0.9)
      .strokeColor(C.tinta)
      .stroke();
    y += 6;

    // ── Datos generales (3 columnas) ──
    const ancho3 = (anchoUtil - 16) / 3;
    const campo = (
      label: string,
      valor: string,
      x: number,
      yAct: number,
      ancho: number,
      destacado = false,
    ) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(5.5)
        .fillColor(C.gris)
        .text(label.toUpperCase(), x, yAct, { width: ancho, lineBreak: false });
      doc
        .font(destacado ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(destacado ? 8 : 7)
        .fillColor(destacado ? C.tinta : C.texto)
        .text(valor ?? '', x, yAct + 6.5, { width: ancho });
    };

    campo('N.º de liquidación', datos.numero, xIzq, y, ancho3, true);
    campo(
      'Fecha de liquidación',
      this.fecha(datos.fecha),
      xIzq + ancho3 + 8,
      y,
      ancho3,
    );
    campo(
      'N.º de trámite',
      datos.nroTramite,
      xIzq + (ancho3 + 8) * 2,
      y,
      ancho3,
    );
    y += 16;
    campo('N.º de cuenta', datos.numeroCuenta, xIzq, y, ancho3, true);
    campo(
      'Titular de la cuenta',
      datos.nombreCuenta,
      xIzq + (ancho3 + 8) * 2,
      y,
      ancho3,
    );
    y += 16;

    // ── Personas ──
    const dibujarGrupoPersonas = (
      titulo: string,
      personas: PersonaLiquidacionPdf[],
    ) => {
      if (!personas.length) return;
      doc
        .font('Helvetica-Bold')
        .fontSize(5.5)
        .fillColor(C.gris)
        .text(titulo, xIzq, y);
      y += 7;

      personas.forEach((p) => {
        const nombre = p.nombre ?? '';
        doc.font('Helvetica-Bold').fontSize(6.5).fillColor(C.texto);
        const anchoNombre = doc.widthOfString(nombre);
        doc.text(nombre, xIzq, y, { lineBreak: false });

        if (p.documento) {
          doc
            .font('Helvetica')
            .fontSize(6)
            .fillColor(C.gris)
            .text(`  ${p.documento}`, xIzq + anchoNombre + 6, y, {
              lineBreak: false,
            });
        }
        y += 8;
      });
      y += 1.5;
    };

    dibujarGrupoPersonas('TITULARES / SOLICITANTES', datos.titulares);
    dibujarGrupoPersonas('REPRESENTANTES LEGALES', datos.representantes);

    // ── Tabla ──
    const cols = [
      { label: 'CÓDIGO', x: xIzq, w: 66, align: 'left' as const },
      { label: 'DESCRIPCIÓN', x: xIzq + 68, w: 256, align: 'left' as const },
      { label: 'CANT.', x: xIzq + 326, w: 34, align: 'right' as const },
      { label: 'P. UNITARIO', x: xIzq + 362, w: 62, align: 'right' as const },
      { label: 'SUBTOTAL', x: xIzq + 426, w: 66, align: 'right' as const },
    ];

    const yFirma = yFin - 28;
    const yLimiteTabla = yFirma - 6;
    const altoHeader = 11;
    const altoTotal = 16;

    // Escala dinámica para que TODOS los aranceles entren
    let alturaFilas = 0;
    doc.font('Helvetica').fontSize(6.2);
    for (const det of datos.detalles) {
      const altoDesc = doc.heightOfString(det.descripcion ?? '', {
        width: cols[1].w - 4,
      });
      alturaFilas += Math.max(8.2, altoDesc + 1.5);
    }

    const espacioDisponible = yLimiteTabla - y - altoHeader - altoTotal - 8;
    let escala = 1;
    if (alturaFilas > espacioDisponible && alturaFilas > 0) {
      escala = Math.max(0.62, espacioDisponible / alturaFilas);
    }

    const fontFila = 6.2 * escala;
    const minFila = Math.max(5.2, 8.2 * escala);

    // Encabezado de tabla: solo texto + una línea debajo
    doc.fillColor(C.tinta).font('Helvetica-Bold').fontSize(5.5);
    cols.forEach((c) =>
      doc.text(c.label, c.x + 2, y + 1.5, {
        width: c.w - 4,
        align: c.align,
        lineBreak: false,
      }),
    );
    y += altoHeader;
    doc
      .moveTo(xIzq, y)
      .lineTo(xDer, y)
      .lineWidth(0.6)
      .strokeColor(C.tinta)
      .stroke();
    y += 2;

    // Filas: sin líneas ni fondos
    for (const det of datos.detalles) {
      doc.font('Helvetica').fontSize(fontFila).fillColor(C.texto);
      const altoDesc = doc.heightOfString(det.descripcion ?? '', {
        width: cols[1].w - 4,
      });
      const altoFila = Math.max(minFila, altoDesc + 1.5);

      doc.text(det.nro_arancel, cols[0].x + 2, y + 1, {
        width: cols[0].w - 4,
        lineBreak: false,
      });
      doc.text(det.descripcion, cols[1].x + 2, y + 1, {
        width: cols[1].w - 4,
      });
      doc.text(String(det.cantidad), cols[2].x + 2, y + 1, {
        width: cols[2].w - 4,
        align: 'right',
        lineBreak: false,
      });
      doc.text(det.precio_unitario, cols[3].x + 2, y + 1, {
        width: cols[3].w - 4,
        align: 'right',
        lineBreak: false,
      });
      doc.text(det.sub_total, cols[4].x + 2, y + 1, {
        width: cols[4].w - 4,
        align: 'right',
        lineBreak: false,
      });
      y += altoFila;
    }

    // ── Total: línea arriba, texto en negrita ──
    y += 2;
    doc
      .moveTo(xIzq, y)
      .lineTo(xDer, y)
      .lineWidth(0.6)
      .strokeColor(C.tinta)
      .stroke();
    doc.fillColor(C.tinta).font('Helvetica-Bold').fontSize(6.5);
    doc.text('TOTAL A PAGAR', xIzq + 2, y + 4, {
      width: cols[4].x - xIzq - 4,
      align: 'right',
    });
    doc.fontSize(8).text(`Bs ${datos.montoTotal}`, cols[4].x + 2, y + 3.5, {
      width: cols[4].w - 4,
      align: 'right',
    });
    y += altoTotal;

    // ── Nota ──
    doc
      .font('Helvetica')
      .fontSize(5.5)
      .fillColor(C.gris)
      .text(
        'Este documento corresponde a una liquidación de aranceles y no constituye comprobante de pago.',
        xIzq,
        y,
        { width: anchoUtil },
      );

    // ── Firma + N.º + [ ORIGINAL / COPIA ] ──
    doc
      .moveTo(xIzq + 20, yFirma)
      .lineTo(xIzq + 140, yFirma)
      .lineWidth(0.5)
      .strokeColor(C.gris)
      .stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(5.5)
      .fillColor(C.tinta)
      .text('RESPONSABLE DE LA ATENCIÓN', xIzq + 20, yFirma + 2.5, {
        width: 120,
        align: 'center',
      });

    doc
      .font('Helvetica')
      .fontSize(6.5)
      .fillColor(C.texto)
      .text(datos.responsable || '—', xIzq + 20, yFirma + 9, {
        width: 120,
        align: 'center',
      });

    doc
      .font('Helvetica')
      .fontSize(5.5)
      .fillColor(C.gris)
      .text('Firma y sello del servidor público', xIzq + 20, yFirma + 16, {
        width: 120,
        align: 'center',
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(6)
      .fillColor(C.gris)
      .text(datos.numero, xDer - 80, yFirma + 2.5, {
        width: 78,
        align: 'right',
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(6)
      .fillColor(C.gris)
      .text(`[ ${tipoCopia} ]`, xIzq, yFirma + 2.5, {
        width: anchoUtil,
        align: 'center',
      });
  }

  private dibujarLogoSimple(
    doc: PDFKit.PDFDocument,
    x: number,
    y: number,
    ancho: number,
  ) {
    try {
      if (!fs.existsSync(this.rutaLogoSimple)) return;
      const buffer = fs.readFileSync(this.rutaLogoSimple);

      const instancia = doc as unknown as {
        openImage: (src: Buffer | string) => ImagenAbierta;
      };
      const imagen = instancia.openImage(buffer);
      const alto = (imagen.height / imagen.width) * ancho;

      doc.save();
      doc.image(buffer, x, y, { width: ancho, height: alto });
      doc.restore();
    } catch {
      // Ignoramos errores de imagen
    }
  }

  private dibujarMarcaDeAgua(doc: PDFKit.PDFDocument) {
    try {
      if (!fs.existsSync(this.rutaLogo)) return;

      const buffer = fs.readFileSync(this.rutaLogo);
      const instancia = doc as unknown as {
        openImage: (src: Buffer | string) => ImagenAbierta;
      };
      const imagen = instancia.openImage(buffer);

      const anchoMarca = 320;
      const altoMarca = anchoMarca * (imagen.height / imagen.width);

      const xMarca = (doc.page.width - anchoMarca) / 2;
      const yMarca = (doc.page.height - altoMarca) / 2;

      doc.save();
      doc.opacity(0.14);
      doc.image(buffer, xMarca, yMarca, { width: anchoMarca });
      doc.restore();
    } catch {
      // Ignoramos errores de imagen para que el documento no falle
    }
  }

  private fecha(iso: string): string {
    const [a, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  }
}
