import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import * as path from 'path';
import * as fs from 'fs';
import { DatosProformaPdf } from './proforma-tributaria-pdf.types';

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
export class ProformaTributariaPdfBuilder {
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

  async construir(datos: DatosProformaPdf): Promise<Buffer> {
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
    datos: DatosProformaPdf,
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
      .text(datos.titulo, xIzq, y, { width: anchoUtil, align: 'center' });
    y += 13;

    doc
      .moveTo(xIzq, y)
      .lineTo(xDer, y)
      .lineWidth(0.9)
      .strokeColor(C.tinta)
      .stroke();
    y += 6;

    // ── Campo etiqueta + valor ──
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

    // ── Datos generales (4 columnas) ──
    const ancho4 = (anchoUtil - 24) / 4;
    const paso = ancho4 + 8;
    campo('N.º de proforma', datos.numero, xIzq, y, ancho4, true);
    campo(
      'Fecha de liquidación',
      datos.fechaLiquidacion,
      xIzq + paso,
      y,
      ancho4,
    );
    campo('Hecho generador', datos.fechaHecho, xIzq + paso * 2, y, ancho4);
    campo('Cotización UFV', datos.valorUfv, xIzq + paso * 3, y, ancho4);
    y += 16;

    // ── Contribuyente y bien (2 columnas) ──
    const anchoCol = (anchoUtil - 16) / 2;
    const xCol2 = xIzq + anchoCol + 16;

    campo(
      'Nombre del contribuyente o razón social',
      datos.titular.nombre,
      xIzq,
      y,
      anchoCol,
    );
    campo('Tipo de bien', datos.bien.tipo, xCol2, y, anchoCol);
    y += 16;

    campo('CI o NIT', datos.titular.documento, xIzq, y, anchoCol);
    campo('Área / zona', datos.bien.area, xCol2, y, anchoCol);
    y += 16;

    campo(
      'Domicilio del contribuyente',
      datos.titular.domicilio,
      xIzq,
      y,
      anchoCol,
    );
    campo('Dirección del bien', datos.bien.direccion, xCol2, y, anchoCol);
    y += 20;

    // ── Total: dos líneas, sin fondo ──
    const totalFormateado = new Intl.NumberFormat('es-BO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(datos.totalPagar);

    doc
      .moveTo(xIzq, y)
      .lineTo(xDer, y)
      .lineWidth(0.6)
      .strokeColor(C.tinta)
      .stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(7.5)
      .fillColor(C.tinta)
      .text('TOTAL A PAGAR BOLIVIANOS', xIzq + 2, y + 6, {
        width: anchoUtil - 130,
        lineBreak: false,
      });
    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor(C.tinta)
      .text(`Bs ${totalFormateado}`, xDer - 122, y + 4, {
        width: 120,
        align: 'right',
        lineBreak: false,
      });
    y += 20;

    doc
      .moveTo(xIzq, y)
      .lineTo(xDer, y)
      .lineWidth(0.6)
      .strokeColor(C.tinta)
      .stroke();
    y += 5;

    // ── Son en letras ──
    doc
      .font('Helvetica-Bold')
      .fontSize(5.5)
      .fillColor(C.gris)
      .text('SON:', xIzq + 2, y + 0.5, { lineBreak: false });
    doc
      .font('Helvetica-Oblique')
      .fontSize(6.5)
      .fillColor(C.texto)
      .text(
        `${datos.totalEnLetras} ${datos.centavos}/100 Bolivianos`,
        xIzq + 26,
        y,
        { width: anchoUtil - 26 },
      );
    y += 13;

    // ── Notas ──
    doc.font('Helvetica').fontSize(5.5).fillColor(C.gris);
    doc.text(
      '• Esta proforma debe ser cancelada dentro del plazo establecido en el Banco Unión. Vencido el plazo, el monto deberá ser recalculado.',
      xIzq,
      y,
      { width: anchoUtil },
    );
    y += 9;
    doc.text(
      '• Esta proforma no tiene validez para trámites en Derechos Reales ni en Notarías de Fe Pública.',
      xIzq,
      y,
      { width: anchoUtil },
    );

    // ── Firma + N.º + [ ORIGINAL / COPIA ] ──
    const yFirma = yFin - 28;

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
      doc.opacity(0.06);
      doc.image(buffer, xMarca, yMarca, { width: anchoMarca });
      doc.restore();
    } catch {
      // Ignoramos errores de imagen para que el documento no falle
    }
  }
}
