import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import {
  DatosFormularioDeclaracionPdf,
  RecursosFormularioPdf,
} from '../formulario-declaracion.types';

@Injectable()
export class FormularioDeclaracionPdfBuilder {
  async construir(
    datos: DatosFormularioDeclaracionPdf,
    recursos: RecursosFormularioPdf,
  ): Promise<Buffer> {
    const doc = new PDFDocument({
      size: [935.43, 612.28],
      margin: 0,
      autoFirstPage: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const dinero = (n: number) =>
        new Intl.NumberFormat('es-BO', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(Number.isFinite(n) ? n : 0);

      // Encabezado
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#153b52')
        .text('GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ', {
          align: 'center',
        });

      doc
        .font('Helvetica')
        .fontSize(7)
        .fillColor('#5f6f7a')
        .text(
          'IMPUESTO DEPARTAMENTAL A LAS SUCESIONES HEREDITARIAS Y TRANSMISIONES GRATUITAS DE BIENES (IDTGB)',
          { align: 'center' },
        );

      doc.moveDown(0.5);

      // Datos generales
      doc.font('Helvetica').fontSize(8).fillColor('#1f1f1f');
      doc.text(`N° de trámite: ${datos.nroTramite}`);
      doc.text(`Tipo de trámite: ${datos.tipoTramite}`);
      doc.text(`Fecha de liquidación: ${datos.fechaLiquidacion}`);
      doc.text(`Beneficiario: ${datos.nombreBeneficiario}`);
      doc.text(`Documento: ${datos.documentoBeneficiario}`);
      doc.text(`Domicilio: ${datos.domicilioBeneficiario}`);
      doc.text(`Teléfono: ${datos.telefonoBeneficiario}`);
      doc.text(`Tipo de transmisión: ${datos.tipoTransmision}`);
      doc.text(`Bien: ${datos.esInmueble ? 'Inmueble' : 'Mueble'}`);

      doc.moveDown(0.5);

      // Actuantes
      doc.font('Helvetica-Bold').fontSize(8).text('Cedentes:');
      doc.font('Helvetica').fontSize(7);
      for (const c of datos.cedentes) {
        doc.text(`- ${c.nombre} | ${c.domicilio} | ${c.participacion}`);
      }

      doc.font('Helvetica-Bold').fontSize(8).text('Adquirentes:');
      doc.font('Helvetica').fontSize(7);
      for (const a of datos.adquirentes) {
        doc.text(`- ${a.nombre} | ${a.domicilio} | ${a.participacion}`);
      }

      doc.moveDown(0.5);

      // Liquidación
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('Liquidación del impuesto:');
      doc.font('Helvetica').fontSize(7);
      doc.text(`Base declarada: ${dinero(datos.baseDeclarada)}`);
      doc.text(`Base actualizada: ${dinero(datos.baseActualizada)}`);
      doc.text(`Impuesto determinado: ${dinero(datos.impuestoDeterminado)}`);
      doc.text(`Exención: ${dinero(datos.exencion)}`);
      doc.text(`Pagos a cuenta: ${dinero(datos.pagosCuenta)}`);
      doc.text(`Tributo omitido: ${dinero(datos.tributoOmitido)}`);
      doc.text(`Otros accesorios: ${dinero(datos.otrosAccesorios)}`);
      doc.text(`Intereses: ${dinero(datos.intereses)}`);
      doc.text(`Multa: ${dinero(datos.multa)}`);
      doc.text(`Deuda UFV: ${dinero(datos.deudaUfv)}`);
      doc
        .font('Helvetica-Bold')
        .text(`TOTAL A PAGAR Bs: ${dinero(datos.totalPagar)}`);

      // QR
      if (recursos.qr) {
        doc.moveDown(0.5);
        doc.image(recursos.qr, { width: 70, align: 'center' });
      }

      // Observaciones
      if (datos.observaciones) {
        doc.moveDown(0.5);
        doc.font('Helvetica').fontSize(7);
        doc.text(`Observaciones: ${datos.observaciones}`);
      }

      // Pie
      doc.moveDown(0.5);
      doc.font('Helvetica').fontSize(6).fillColor('#5f6f7a');
      doc.text(`Impreso el ${recursos.fechaImpresion}`, { align: 'right' });

      doc.end();
    });

    return buffer;
  }
}