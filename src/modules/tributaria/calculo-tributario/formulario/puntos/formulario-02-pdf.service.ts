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
  fecha_liquidacion_dia: { page: 2, x: 174, y: 450, width: 26, height: 11 },
  fecha_liquidacion_mes: { page: 2, x: 228, y: 450, width: 46, height: 15 },
  fecha_liquidacion_anio: { page: 2, x: 299, y: 450, width: 46, height: 13 },
  check_transmision_entre_vivos: {
    page: 2,
    x: 472,
    y: 450,
    width: 17,
    height: 14,
  },
  check_sucesion: { page: 2, x: 554, y: 450, width: 17, height: 11 },
  nro_tramite: { page: 2, x: 656, y: 450, width: 121, height: 15 },

  beneficiario_nombre: { page: 2, x: 254, y: 433, width: 512, height: 13 },
  beneficiario_domicilio: { page: 2, x: 187, y: 419, width: 568, height: 17 },
  beneficiario_ci_nit: { page: 2, x: 83, y: 406, width: 113, height: 16 },
  beneficiario_telefono: { page: 2, x: 288, y: 406, width: 124, height: 14 },
  check_persona_natural: { page: 2, x: 602, y: 406, width: 20, height: 10 },
  check_persona_juridica: { page: 2, x: 738, y: 406, width: 22, height: 12 },

  mueble_tipo_casco: { page: 2, x: 131, y: 276, width: 116, height: 13 },
  mueble_eslora: { page: 2, x: 279, y: 276, width: 79, height: 12 },
  mueble_material_construccion: {
    page: 2,
    x: 105,
    y: 264,
    width: 254,
    height: 9,
  },
  mueble_potencia_motor: { page: 2, x: 107, y: 252, width: 141, height: 10 },
  mueble_matricula_nautica: { page: 2, x: 286, y: 252, width: 72, height: 9 },

  mueble_marca_aeronave: { page: 2, x: 106, y: 238, width: 187, height: 12 },
  mueble_modelo_aeronave: { page: 2, x: 73, y: 227, width: 175, height: 11 },
  mueble_matricula_aeronave: { page: 2, x: 286, y: 225, width: 74, height: 13 },

  mueble_tipo_vehiculo: { page: 2, x: 102, y: 212, width: 146, height: 14 },
  mueble_marca_vehiculo: { page: 2, x: 274, y: 215, width: 84, height: 9 },
  mueble_modelo_vehiculo: { page: 2, x: 72, y: 203, width: 177, height: 9 },
  mueble_cilindrada: { page: 2, x: 286, y: 201, width: 73, height: 13 },
  mueble_procedencia: { page: 2, x: 82, y: 189, width: 163, height: 11 },
  mueble_nro_placa: { page: 2, x: 289, y: 190, width: 69, height: 10 },

  mueble_descripcion_otros: { page: 2, x: 41, y: 156, width: 314, height: 13 },

  mueble_fecha_dia: { page: 2, x: 204, y: 144, width: 30, height: 13 },
  mueble_fecha_mes: { page: 2, x: 256, y: 144, width: 36, height: 13 },
  mueble_fecha_anio: { page: 2, x: 316, y: 145, width: 39, height: 11 },

  check_alicuota_1: { page: 2, x: 158, y: 124, width: 22, height: 13 },
  check_alicuota_10: { page: 2, x: 255, y: 127, width: 20, height: 11 },
  check_alicuota_30: { page: 2, x: 340, y: 125, width: 19, height: 13 },

  numero_rectificacion: { page: 2, x: 657, y: 288, width: 117, height: 19 },

  base_imponible_declarada: { page: 2, x: 543, y: 248, width: 89, height: 15 },
  base_imponible_actualizada: {
    page: 2,
    x: 543,
    y: 237,
    width: 85,
    height: 12,
  },
  impuesto_determinado: { page: 2, x: 545, y: 224, width: 81, height: 10 },
  exencion: { page: 2, x: 546, y: 209, width: 81, height: 13 },
  pagos_a_cuenta_realizados_declaracion_jurada: {
    page: 2,
    x: 548,
    y: 184,
    width: 74,
    height: 14,
  },
  tributo_omitido: { page: 2, x: 549, y: 157, width: 77, height: 14 },
  otros_accesorios: { page: 2, x: 549, y: 146, width: 76, height: 10 },
  intereses: { page: 2, x: 550, y: 133, width: 75, height: 13 },
  multa: { page: 2, x: 549, y: 119, width: 78, height: 14 },
  total_deuda_tributaria: { page: 2, x: 549, y: 92, width: 76, height: 15 },
  total_pagar_bolivianos: { page: 2, x: 549, y: 80, width: 79, height: 13 },

  observaciones: { page: 2, x: 421, y: 39, width: 343, height: 20 },

  qr: { page: 2, x: 803, y: 233, width: 64, height: 54 },
};

const COLUMNAS_ACTORES = [
  { nombre: 'EnajenanteA', x: 43, y: 361, width: 183, height: 11 },
  { nombre: 'DomicilioA', x: 238, y: 361, width: 121, height: 15 },
  { nombre: 'ParticipacionA', x: 364, y: 361, width: 39, height: 11 },
  { nombre: 'AdquirenteB', x: 411, y: 361, width: 181, height: 11 },
  { nombre: 'DomicilioB', x: 603, y: 361, width: 116, height: 13 },
  { nombre: 'ParticipacionB', x: 724, y: 361, width: 47, height: 13 },
];

for (const columna of COLUMNAS_ACTORES) {
  for (let i = 1; i <= 5; i++) {
    COORDENADAS_FORMULARIO[`${columna.nombre}_${i}`] = {
      page: 2,
      x: columna.x,
      y: columna.y - (i - 1) * 13,
      width: columna.width,
      height: columna.height,
    };
  }
}

@Injectable()
export class Formulario02PdfService {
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
            nombreCampo === 'mueble_fecha_mes' ||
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
