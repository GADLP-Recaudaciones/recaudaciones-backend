import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { generarQrBuffer } from '../util/qr.util';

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

const COORDENADAS_FORMULARIO: Record<string, CoordenadaFormulario> = {
  // I. Datos generales
  fecha_liquidacion_dia: { page: 2, x: 179, y: 451, width: 23, height: 10 },
  fecha_liquidacion_mes: { page: 2, x: 232, y: 450, width: 41, height: 11 },
  fecha_liquidacion_anio: { page: 2, x: 307, y: 450, width: 34, height: 9 },
  check_transmision_entre_vivos: {
    page: 2,
    x: 470,
    y: 450,
    width: 16,
    height: 8,
  },
  check_sucesion: { page: 2, x: 553, y: 450, width: 15, height: 9 },
  numero_tramite: { page: 2, x: 660, y: 449, width: 109, height: 11 },
  beneficiario_nombre: { page: 2, x: 248, y: 436, width: 523, height: 11 },
  beneficiario_domicilio: { page: 2, x: 180, y: 422, width: 591, height: 12 },
  beneficiario_ci_nit: { page: 2, x: 86, y: 408, width: 102, height: 11 },
  beneficiario_telefono: { page: 2, x: 300, y: 408, width: 107, height: 12 },
  check_persona_natural: { page: 2, x: 603, y: 408, width: 16, height: 12 },
  check_persona_juridica: { page: 2, x: 739, y: 408, width: 19, height: 11 },

  // Datos del mueble (motonave / aeronave / vehículo)
  mueble_tipo_casco: { page: 2, x: 140, y: 275, width: 104, height: 12 },
  mueble_eslora: { page: 2, x: 278, y: 275, width: 73, height: 11 },
  mueble_material_construccion: {
    page: 2,
    x: 114,
    y: 263,
    width: 229,
    height: 13,
  },
  mueble_potencia_motor: { page: 2, x: 120, y: 250, width: 125, height: 11 },
  mueble_matricula_nautica: { page: 2, x: 293, y: 252, width: 60, height: 11 },

  mueble_marca_aeronave: { page: 2, x: 114, y: 239, width: 175, height: 14 },
  mueble_modelo_aeronave: { page: 2, x: 88, y: 226, width: 161, height: 12 },
  mueble_matricula_aeronave: { page: 2, x: 291, y: 227, width: 63, height: 11 },

  mueble_tipo_vehiculo: { page: 2, x: 109, y: 216, width: 136, height: 10 },
  mueble_marca_vehiculo: { page: 2, x: 280, y: 216, width: 73, height: 11 },
  mueble_modelo_vehiculo: { page: 2, x: 79, y: 202, width: 165, height: 13 },
  mueble_cilindrada: { page: 2, x: 292, y: 201, width: 63, height: 12 },
  mueble_procedencia: { page: 2, x: 88, y: 189, width: 158, height: 12 },
  mueble_nro_placa: { page: 2, x: 292, y: 191, width: 65, height: 11 },

  // Fechas del hecho generador
  mueble_fecha_dia: { page: 2, x: 205, y: 147, width: 27, height: 9 },
  mueble_fecha_mes: { page: 2, x: 261, y: 146, width: 26, height: 10 },
  mueble_fecha_anio: { page: 2, x: 318, y: 145, width: 38, height: 13 },

  // Alícuotas
  check_alicuota_1: { page: 2, x: 160, y: 126, width: 17, height: 9 },
  check_alicuota_10: { page: 2, x: 257, y: 126, width: 17, height: 10 },
  check_alicuota_20: { page: 2, x: 341, y: 127, width: 17, height: 11 },

  // V. Liquidación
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

  // Observaciones
  observaciones: { page: 2, x: 421, y: 39, width: 343, height: 20 },

  // QR (mismo lugar aproximado que el Formulario 01; ajusta si el 02 tiene otro hueco)
  qr: { page: 2, x: 803, y: 233, width: 64, height: 54 },
};

// Actores: 5 filas, cada fila baja 13 en Y.
const COLUMNAS_ACTORES = [
  { nombre: 'EnajenanteA', x: 47, y: 360, width: 172, height: 12 },
  { nombre: 'DomicilioA', x: 249, y: 360, width: 88, height: 13 },
  { nombre: 'ParticipacionA', x: 364, y: 362, width: 40, height: 12 },
  { nombre: 'AdquirenteB', x: 429, y: 362, width: 151, height: 13 },
  { nombre: 'DomicilioB', x: 612, y: 359, width: 97, height: 13 },
  { nombre: 'ParticipacionB', x: 725, y: 360, width: 47, height: 14 },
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

          const texto = String(valor).trim();
          if (!texto) continue;
          if (nombreCampo === 'qr') continue;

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
