import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { generarQrBuffer } from '../../util/qr.util';

interface CoordenadaFormulario {
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

const PAGE_WIDTH = 936;
const PAGE_HEIGHT = 572;
const TAMANIO_FUENTE = 8;

const MESES_NUMERO: Record<string, string> = {
  ENERO: '01',
  FEBRERO: '02',
  MARZO: '03',
  ABRIL: '04',
  MAYO: '05',
  JUNIO: '06',
  JULIO: '07',
  AGOSTO: '08',
  SEPTIEMBRE: '09',
  OCTUBRE: '10',
  NOVIEMBRE: '11',
  DICIEMBRE: '12',
};

function mesANumero(valor: string): string {
  const limpio = valor.trim().toUpperCase();
  if (/^\d{1,2}$/.test(limpio)) {
    return limpio.padStart(2, '0');
  }
  return MESES_NUMERO[limpio] ?? valor;
}

const COORDENADAS_FORMULARIO: Record<string, CoordenadaFormulario> = {
  fecha_liquidacion_dia: { page: 1, x: 198, y: 516, width: 24, height: 9 },
  fecha_liquidacion_mes: { page: 1, x: 272, y: 516, width: 55, height: 9 },
  fecha_liquidacion_anio: { page: 1, x: 366, y: 516, width: 26, height: 10 },
  check_transmision_entre_vivos: {
    page: 1,
    x: 559,
    y: 516,
    width: 16,
    height: 9,
  },
  check_sucesion: { page: 1, x: 658, y: 516, width: 15, height: 10 },
  numero_tramite: { page: 1, x: 809, y: 516, width: 64, height: 11 },
  beneficiario_nombre: { page: 1, x: 289, y: 495, width: 482, height: 16 },
  beneficiario_domicilio: { page: 1, x: 204, y: 484, width: 231, height: 9 },
  beneficiario_ci_nit: { page: 1, x: 96, y: 466, width: 98, height: 9 },
  beneficiario_telefono: { page: 1, x: 344, y: 466, width: 86, height: 13 },
  check_persona_natural: { page: 1, x: 719, y: 466, width: 14, height: 8 },
  check_persona_juridica: { page: 1, x: 883, y: 466, width: 15, height: 13 },
  check_urbano: { page: 1, x: 83, y: 295, width: 17, height: 10 },
  check_rural: { page: 1, x: 153, y: 295, width: 17, height: 11 },
  inmueble_ciudad_localidad: {
    page: 1,
    x: 283,
    y: 295,
    width: 116,
    height: 11,
  },
  check_terreno: { page: 1, x: 84, y: 281, width: 18, height: 10 },
  check_casa: { page: 1, x: 148, y: 281, width: 23, height: 11 },
  check_departamento: { page: 1, x: 266, y: 281, width: 17, height: 11 },
  check_otros: { page: 1, x: 391, y: 281, width: 16, height: 10 },
  inmueble_direccion: { page: 1, x: 104, y: 253, width: 282, height: 22 },
  inmueble_folio_real: { page: 1, x: 210, y: 237, width: 192, height: 10 },
  inmueble_fecha_dia: { page: 1, x: 241, y: 218, width: 29, height: 13 },
  inmueble_fecha_mes: { page: 1, x: 305, y: 218, width: 55, height: 11 },
  inmueble_fecha_anio: { page: 1, x: 374, y: 218, width: 33, height: 10 },
  inmueble_superficie_total: { page: 1, x: 127, y: 207, width: 69, height: 11 },
  inmueble_superficie_transferida: {
    page: 1,
    x: 328,
    y: 207,
    width: 62,
    height: 13,
  },
  numero_rectificacion: { page: 1, x: 789, y: 305, width: 92, height: 18 },
  base_imponible_declarada: { page: 1, x: 680, y: 272, width: 68, height: 14 },
  base_imponible_actualizada: { page: 1, x: 680, y: 259, width: 55, height: 9 },
  impuesto_determinado: { page: 1, x: 680, y: 238, width: 54, height: 15 },
  exencion: { page: 1, x: 680, y: 226, width: 56, height: 15 },
  pagos_a_cuenta_realizados_declaracion_jurada: {
    page: 1,
    x: 680,
    y: 195,
    width: 51,
    height: 13,
  },
  tributo_omitido: { page: 1, x: 680, y: 163, width: 37, height: 14 },
  otros_accesorios: { page: 1, x: 680, y: 146, width: 38, height: 16 },
  intereses: { page: 1, x: 680, y: 130, width: 36, height: 15 },
  multa: { page: 1, x: 680, y: 116, width: 32, height: 11 },
  total_deuda_tributaria: { page: 1, x: 680, y: 84, width: 45, height: 14 },
  total_pagar_bolivianos: { page: 1, x: 680, y: 70, width: 54, height: 16 },
  observaciones: { page: 1, x: 501, y: 32, width: 405, height: 13 },
  qr: { page: 1, x: 803, y: 233, width: 64, height: 54 },
  check_alicuota_1: { page: 1, x: 118, y: 134, width: 20, height: 16 },
  check_alicuota_10: { page: 1, x: 260, y: 134, width: 17, height: 18 },
  check_alicuota_20: { page: 1, x: 396, y: 134, width: 18, height: 17 },
};

const COLUMNAS_ACTORES = [
  { nombre: 'Enajente_cedente', x: 94, y: 410, width: 107, height: 13 },
  { nombre: 'DonicilioA', x: 309, y: 409, width: 52, height: 14 },
  { nombre: 'ParticipacionA', x: 425, y: 406, width: 33, height: 16 },
  { nombre: 'Adquirientes_cesionario', x: 512, y: 406, width: 136, height: 16 },
  { nombre: 'DonicilioB', x: 739, y: 405, width: 69, height: 14 },
  { nombre: 'ParticipacionB', x: 863, y: 406, width: 41, height: 15 },
];

for (const columna of COLUMNAS_ACTORES) {
  for (let i = 1; i <= 6; i++) {
    COORDENADAS_FORMULARIO[`${columna.nombre}_${i}`] = {
      page: 1,
      x: columna.x,
      y: columna.y - (i - 1) * 13,
      width: columna.width,
      height: columna.height,
    };
  }
}

@Injectable()
export class Formulario01PdfService {
  private readonly frontendUrl =
    process.env.FRONTEND_URL ?? 'http://localhost:3000';

  async generarFormularioDeclaracionPdf(
    transmisionId: string,
    datos: { campos: Record<string, any> },
  ): Promise<Buffer> {
    const urlVerificacion = `${this.frontendUrl}/verificacion/${transmisionId}`;
    const qrBuffer = await generarQrBuffer(urlVerificacion);

    const doc = new PDFDocument({
      size: [PAGE_WIDTH, PAGE_HEIGHT],
      margin: 0,
      autoFirstPage: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      try {
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        for (const [nombreCampo, valor] of Object.entries(datos.campos)) {
          const coordenada = COORDENADAS_FORMULARIO[nombreCampo];
          if (!coordenada || valor === null || valor === undefined) continue;

          let texto = String(valor).trim();
          if (!texto) continue;
          if (nombreCampo === 'qr') continue;

          if (
            nombreCampo === 'fecha_liquidacion_mes' ||
            nombreCampo === 'inmueble_fecha_mes'
          ) {
            texto = mesANumero(texto);
          }

          doc
            .font('Helvetica')
            .fontSize(TAMANIO_FUENTE)
            .fillColor('#000000')
            .text(texto, coordenada.x, PAGE_HEIGHT - coordenada.y, {
              width: coordenada.width,
              lineBreak: false,
            });
        }

        const qrCoordenada = COORDENADAS_FORMULARIO.qr;
        doc.image(qrBuffer, qrCoordenada.x, PAGE_HEIGHT - qrCoordenada.y, {
          width: 54,
          height: 54,
        });

        doc.end();
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });

    return buffer;
  }
}
