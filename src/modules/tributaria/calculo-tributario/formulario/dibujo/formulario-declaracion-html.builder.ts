import { Injectable } from '@nestjs/common';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { generarQrBuffer } from '../../util/qr.util';
import { fechaFormatoBoliviano } from '../../util/formulario-fechas.util';
import { numeroEnLetras } from '../../util/formulario-numero-letras.util';
import { DatosFormularioDeclaracionPdf } from '../formulario-declaracion.types';

@Injectable()
export class FormularioDeclaracionHtmlBuilder {
  private logoDataUriCache: string | null = null;
  private escudoDataUriCache: string | null = null;

  private rutaRecurso(nombre: string): string {
    const fuente = join(process.cwd(), 'src', 'assets', nombre);
    return existsSync(fuente) ? fuente : join(process.cwd(), 'dist', 'assets', nombre);
  }

  private getLogoDataUri(): string {
    if (this.logoDataUriCache) return this.logoDataUriCache;
    const ruta = this.rutaRecurso('logo-simple.png');
    const base64 = readFileSync(ruta).toString('base64');
    this.logoDataUriCache = `data:image/png;base64,${base64}`;
    return this.logoDataUriCache;
  }

  private getEscudoDataUri(): string {
    if (this.escudoDataUriCache) return this.escudoDataUriCache;
    const ruta = this.rutaRecurso('logo-gadlp.png');
    const base64 = readFileSync(ruta).toString('base64');
    this.escudoDataUriCache = `data:image/png;base64,${base64}`;
    return this.escudoDataUriCache;
  }

  async construirSvg(
    datos: DatosFormularioDeclaracionPdf,
    modo: 'normal' | 'verificacion' | 'borrador' = 'normal',
  ): Promise<string> {
    const esVerificacion = modo === 'verificacion';
    const esBorrador = modo === 'borrador';
    const esc = (valor: unknown) =>
      String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const texto = (
      x: number,
      y: number,
      ancho: number,
      valor: unknown,
      tamano = 13,
      peso = 400,
      ancla = 'start',
    ) => {
      const contenido = String(valor ?? '').trim();
      if (!contenido) return '';
      const fuente = Math.min(
        tamano,
        Math.max(9, ancho / Math.max(contenido.length * 0.5, 1)),
      );
      return `<text x="${x}" y="${y}" text-anchor="${ancla}" font-family="Arial,Helvetica,sans-serif" font-size="${fuente}" font-weight="${peso}" fill="#171717">${esc(contenido)}</text>`;
    };
    const linea = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      grosor = 0.9,
    ) =>
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#333" stroke-width="${grosor}"/>`;
    const caja = (
      x: number,
      y: number,
      ancho: number,
      alto: number,
      relleno = '#fff',
    ) =>
      `<rect x="${x}" y="${y}" width="${ancho}" height="${alto}" fill="${relleno}" stroke="#333" stroke-width="0.9"/>`;
      const banda = (
      x: number,
      y: number,
      ancho: number,
      titulo: string,
      numero?: string,
    ) =>
      `${caja(x, y, ancho, 25, '#caa24c')}${numero ? `<circle cx="${x - 12}" cy="${y + 12.5}" r="11" fill="#caa24c"/><text x="${x - 12}" y="${y + 16}" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">${numero}</text>` : ''}${texto(x + ancho / 2, y + 18, ancho - 14, titulo, 13, 700, 'middle')}`;
    const marca = (x: number, y: number, marcado: boolean) =>
      `${caja(x, y, 16, 14)}${marcado ? texto(x + 8, y + 12, 15, 'X', 13, 700, 'middle') : ''}`;
    const dinero = (valor: number) =>
      new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number.isFinite(valor) ? valor : 0);
    const [diaLiquidacion = '', mesLiquidacion = '', anioLiquidacion = ''] =
      datos.fechaLiquidacion.split('/');
    // Para inmueble se usa la fecha de transmisión del inmueble; para mueble la del mueble.
    const [diaHecho = '', mesHecho = '', anioHecho = ''] = (
      datos.esInmueble
        ? datos.inmueble.fechaTransmision
        : datos.mueble.fechaTransmision
    ).split('/');
    // Sección III: título y cuerpo cambian según el tipo de bien.
    const tituloSeccionIII = datos.esInmueble
      ? 'DATOS DEL INMUEBLE QUE SE TRANSMITE'
      : 'DATOS DEL MUEBLE REGISTRABLE QUE SE TRANSMITE';
    const tipoBienMueble = (datos.mueble.tipoBien ?? '').toUpperCase();
    const esMotonave = /MOTONAVE|EMBARCACION|BARCO/i.test(tipoBienMueble);
    const esAeronave = /AERONAVE|AVION|AEROPLANO/i.test(tipoBienMueble);
    const esVehiculo = /VEHICULO|AUTOMOVIL|CAMION|MOTO/i.test(tipoBienMueble);

    const totalFilasActuantes = 9;
    const altoFilaActuante = 16;
    const yCabeceraActuantes = 201;
    const yInicioFilasActuantes = 217;
    const yFinActuantes = yInicioFilasActuantes + totalFilasActuantes * altoFilaActuante;
    const filasActuantes = Array.from(
      { length: totalFilasActuantes },
      (_, indice) => {
        const esUltimaFila = indice === totalFilasActuantes - 1;
        const cedentes = esUltimaFila
          ? datos.cedentes.slice(indice)
          : datos.cedentes.slice(indice, indice + 1);
        const adquirentes = esUltimaFila
          ? datos.adquirentes.slice(indice)
          : datos.adquirentes.slice(indice, indice + 1);
        const y = yInicioFilasActuantes + indice * altoFilaActuante;
        return [
          texto(
            43,
            y + 11,
            174,
            cedentes
              .map((item) => item.nombre)
              .filter(Boolean)
              .join(' / '),
            9,
          ),
          texto(
            233,
            y + 10,
            234,
            cedentes
              .map((item) => item.domicilio)
              .filter(Boolean)
              .join(' / '),
            10,
          ),
          texto(
            483,
            y + 10,
            134,
            cedentes
              .map((item) => item.participacion)
              .filter(Boolean)
              .join(' / '),
            10,
          ),
          texto(
            633,
            y + 10,
            174,
            adquirentes
              .map((item) => item.nombre)
              .filter(Boolean)
              .join(' / '),
            9,
          ),
          texto(
            823,
            y + 10,
            234,
            adquirentes
              .map((item) => item.domicilio)
              .filter(Boolean)
              .join(' / '),
            10,
          ),
          texto(
            1073,
            y + 10,
            159,
            adquirentes
              .map((item) => item.participacion)
              .filter(Boolean)
              .join(' / '),
            10,
          ),
        ].join('');
      },
    ).join('');
    const lineasTabla = [
      {
        y: 460,
        label: 'Base Imponible Declarada',
        valor: dinero(datos.baseDeclarada),
      },
      {
        y: 480,
        label: 'Base Imponible Actualizada',
        valor: dinero(datos.baseActualizada),
      },
      {
        y: 500,
        label: 'Impuesto Determinado',
        valor: dinero(datos.impuestoDeterminado),
      },
      { y: 520, label: 'Exención', valor: `${Number(datos.exencion ?? 0)}` },
      {
        y: 540,
        label: '',
        valor: '',
      },
      {
        y: 560,
        label: 'Pagos a Cuenta Realizados en Declaración jurada anterior',
        valor: dinero(datos.pagosCuenta),
      },
      { y: 580, label: '', valor: '' },
      { y: 600, label: 'Tributo Omitido', valor: dinero(datos.tributoOmitido) },
      {
        y: 620,
        label: 'Otros Accesorios (si corresponde) (**)',
        valor: dinero(datos.otrosAccesorios),
      },
      { y: 640, label: 'Intereses', valor: dinero(datos.intereses) },
      { y: 660, label: 'Multa por Incumplimiento', valor: dinero(datos.multa) },
      {
        y: 680,
        label: 'TOTAL DEUDA TRIBUTARIA (UFV)',
        valor: dinero(datos.deudaUfv),
        negrita: true,
      },
      {
        y: 700,
        label: 'TOTAL A PAGAR BOLIVIANOS (Bs)',
        valor: dinero(datos.totalPagar),
        negrita: true,
      },
    ];
    const cuerpoTabla = lineasTabla
      .map((fila, indice) => {
        const y = fila.y;
        const tamano = fila.negrita ? 11 : indice === 4 ? 9.5 : 10.5;
        return `${texto(579, y, 230, fila.label, tamano, fila.negrita ? 700 : 400)}${texto(993, y, 176, fila.valor, 11, fila.negrita ? 700 : 400, 'end')}`;
      })
      .join('');
    // QR de verificación (mismo contenido que usan los servicios de PDF).
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
    const urlVerificacion = `${frontendUrl}/verificacion/${datos.transmisionId}`;
    let qrDataUri = '';
    try {
      const qrBuffer = await generarQrBuffer(urlVerificacion);
      qrDataUri = `data:image/png;base64,${qrBuffer.toString('base64')}`;
    } catch {
      qrDataUri = '';
    }
    const bloqueQr = esVerificacion
      ? `${caja(1000, 425, 240, 340)}
      <circle cx="1120" cy="510" r="46" fill="none" stroke="#1b7f3a" stroke-width="7"/>
      <path d="M1097 510 L1113 527 L1144 492" fill="none" stroke="#1b7f3a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="1120" y="595" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="18" font-weight="700" letter-spacing="1.2" fill="#1b7f3a">FORMULARIO VÁLIDO</text>
      <text x="1120" y="617" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="13" font-weight="700" fill="#1b7f3a">Registrado en el GADLP</text>
      <text x="1120" y="637" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-size="11" fill="#1b7f3a">Documento verificado</text>`
      : esBorrador
        ? `${caja(1000, 425, 240, 340)}`
        : `${caja(1000, 425, 240, 340)}
      ${caja(1065, 440, 110, 110, '#fff')}
      ${qrDataUri ? `<image href="${qrDataUri}" x="1065" y="440" width="110" height="110" preserveAspectRatio="xMidYMid meet"/>` : `${texto(1120, 485, 100, 'QR', 28, 700, 'middle')}${texto(1120, 505, 100, 'verificación', 9, 400, 'middle')}`}
      ${texto(1120, 570, 200, 'Escanee para verificar', 10, 400, 'middle')}
      ${texto(1120, 582, 200, 'la autenticidad del formulario', 10, 400, 'middle')}
      ${texto(1120, 715, 220, 'Sello del Gobierno Autónomo', 12, 400, 'middle')}
      ${texto(1120, 729, 220, 'Departamental de La Paz', 12, 400, 'middle')}`;
    const bloqueFirma = esVerificacion
      ? `${texto(48, datos.esInmueble ? yFinActuantes + 243 : yFinActuantes + 302, 600, 'LOS DATOS CONTENIDOS EN ESTE FORMULARIO DEBEN COINCIDIR', 12, 800, 'start')}${texto(48, datos.esInmueble ? yFinActuantes + 258 : yFinActuantes + 317, 600, 'CON LOS DEL EXPEDIENTE FÍSICO; CASO CONTRARIO, QUEDA INVALIDADO.', 12, 800, 'start')}${linea(48, datos.esInmueble ? yFinActuantes + 272 : yFinActuantes + 331, 668, datos.esInmueble ? yFinActuantes + 272 : yFinActuantes + 331)}<text x="48" y="${datos.esInmueble ? yFinActuantes + 294 : yFinActuantes + 353}" font-family="Georgia,'Times New Roman',serif" font-size="14" font-weight="700" fill="#b71c1c">Documento verificado emitido por el Sistema de Recaudaciones.</text><text x="48" y="${datos.esInmueble ? yFinActuantes + 315 : yFinActuantes + 374}" font-family="Georgia,'Times New Roman',serif" font-size="13" font-weight="700" fill="#b71c1c">Copia válida para consulta; no reemplaza al formulario original firmado.</text>`
      : esBorrador
        ? `${texto(48, datos.esInmueble ? yFinActuantes + 243 : yFinActuantes + 302, 500, 'JURO LA EXACTITUD DE LA PRESENTE DECLARACIÓN (Parágrafo I, Art. 78 Ley Nº 2492)', 11)}${linea(175, datos.esInmueble ? yFinActuantes + 357 : yFinActuantes + 362, 388, datos.esInmueble ? yFinActuantes + 357 : yFinActuantes + 362)}${texto(281, datos.esInmueble ? yFinActuantes + 372 : yFinActuantes + 377, 230, 'Firma del sujeto pasivo o tercer responsable', 12, 400, 'middle')}${texto(45, datos.esInmueble ? yFinActuantes + 387 : yFinActuantes + 385, 100, 'Aclaración de Firma:', 11)}${linea(140, datos.esInmueble ? yFinActuantes + 389 : yFinActuantes + 387, 555, datos.esInmueble ? yFinActuantes + 389 : yFinActuantes + 387)}${texto(45, datos.esInmueble ? yFinActuantes + 399 : yFinActuantes + 397, 35, 'C.I.:', 11)}${linea(82, datos.esInmueble ? yFinActuantes + 401 : yFinActuantes + 399, 555, datos.esInmueble ? yFinActuantes + 401 : yFinActuantes + 399)}`
        : `${texto(48, datos.esInmueble ? yFinActuantes + 243 : yFinActuantes + 302, 500, 'JURO LA EXACTITUD DE LA PRESENTE DECLARACIÓN (Parágrafo I, Art. 78 Ley Nº 2492)', 11)}${linea(175, datos.esInmueble ? yFinActuantes + 357 : yFinActuantes + 362, 388, datos.esInmueble ? yFinActuantes + 357 : yFinActuantes + 362)}${texto(281, datos.esInmueble ? yFinActuantes + 372 : yFinActuantes + 377, 230, 'Firma del sujeto pasivo o tercer responsable', 12, 400, 'middle')}${texto(45, datos.esInmueble ? yFinActuantes + 387 : yFinActuantes + 385, 100, 'Aclaración de Firma:', 11)}${linea(140, datos.esInmueble ? yFinActuantes + 389 : yFinActuantes + 387, 555, datos.esInmueble ? yFinActuantes + 389 : yFinActuantes + 387)}${texto(45, datos.esInmueble ? yFinActuantes + 399 : yFinActuantes + 397, 35, 'C.I.:', 11)}${linea(82, datos.esInmueble ? yFinActuantes + 401 : yFinActuantes + 399, 555, datos.esInmueble ? yFinActuantes + 401 : yFinActuantes + 399)}`;
    const bloquePie = esVerificacion
      ? `${texto(40, 778, 420, '(*) La deuda tributaria será determinada posterior a la fecha de vencimiento.', 7, 400, 'start')}${texto(40, 787, 420, '(**) Se determinarán los accesorios correspondientes de acuerdo a la ley vigente en el que se dio el Hecho Generador.', 7, 400, 'start')}`
      : `${texto(40, 778, 420, '(*) La deuda tributaria será determinada posterior a la fecha de vencimiento.', 7, 400, 'start')}${texto(40, 787, 420, '(**) Se determinarán los accesorios correspondientes de acuerdo a la ley vigente en el que se dio el Hecho Generador.', 7, 400, 'start')}${texto(637.5, 783, 400, datos.usuarioGenerador || '—', 7, 400, 'middle')}${texto(1230, 778, 150, fechaFormatoBoliviano(new Date()), 7, 400, 'end')}${texto(1230, 787, 150, new Intl.DateTimeFormat('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/La_Paz' }).format(new Date()), 7, 400, 'end')}`;
    const marcaAguaBorrador = esBorrador
      ? `<g transform="translate(660, 394) rotate(-30)" opacity="0.15" pointer-events="none">
      <text x="0" y="-40" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="120" font-weight="900" fill="#c62828" letter-spacing="4">NO VÁLIDO</text>
      <text x="0" y="80" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="72" font-weight="900" fill="#c62828" letter-spacing="4">PENDIENTE DE PAGO</text>
    </g>`
      : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1320 789" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%"><g transform="translate(43, 0)">
      <rect width="1320" height="789" fill="#fff"/>
      ${caja(35, 24, 1205, 744)}
      ${marcaAguaBorrador}
      <image href="${this.getEscudoDataUri()}" x="308" y="116" width="660" height="640" preserveAspectRatio="xMidYMid meet" style="opacity:0.06"/>
      ${caja(45, 28, 136, 66)}${texto(53, 48, 120, 'FORMULARIO Nº', 15, 700)}${texto(113, 91, 90, datos.esInmueble ? '01' : '02', 47, 500, 'middle')}
      ${texto(185, 43, 120, 'El presente formulario', 13)}${texto(185, 59, 120, 'se considera', 13)}${texto(185, 75, 120, 'Declaración Jurada', 13)}
      ${texto(672, 43, 700, 'IMPUESTO DEPARTAMENTAL A LAS SUCESIONES', 21, 700, 'middle')}${texto(672, 64, 840, 'HEREDITARIAS Y TRANSMISIONES GRATUITAS DE BIENES (IDTGB)', 21, 700, 'middle')}${texto(672, 87, 700, datos.esInmueble ? 'CESIÓN DE BIENES INMUEBLES' : 'CESIÓN DE BIENES MUEBLES, CUOTAS DE CAPITAL Y DERECHOS', 22, 700, 'middle')}
      <image href="${this.getLogoDataUri()}" x="1128" y="16" width="104" height="104" preserveAspectRatio="xMidYMid meet"/>
        ${linea(35, 100, 1240, 100)}${linea(35, 120, 1240, 120)}${linea(35, 140, 1240, 140)}${linea(35, 160, 1240, 160)}
      <circle cx="23" cy="110" r="11" fill="#caa24c"/><text x="23" y="114" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">I</text>
      ${linea(210, 100, 210, 120)}${linea(294, 100, 294, 120)}${linea(405, 100, 405, 120)}${linea(520, 100, 520, 120)}${linea(748, 100, 748, 120)}${linea(884, 100, 884, 120)}
      ${texto(48, 114, 160, 'FECHA DE LIQUIDACIÓN', 13)}${texto(216, 114, 30, 'DÍA:', 12)}${texto(300, 114, 38, 'MES:', 12)}${texto(411, 114, 38, 'AÑO:', 12)}
      ${texto(50, 134, 340, 'NOMBRE Y APELLIDO O RAZÓN SOCIAL DEL BENEFICIARIO:', 12)}${texto(50, 154, 300, 'DOMICILIO LEGAL DEL BENEFICIARIO:', 12)}
      ${texto(50, 174, 70, 'C.I./NIT:', 12)}${texto(303, 174, 145, 'TELÉFONO/CELULAR:', 12)}${texto(626, 174, 330, 'PERSONA NATURAL / EMPRESA UNIPERSONAL', 12)}${texto(1009, 174, 150, 'PERSONA JURÍDICA:', 12)}
      ${linea(297, 160, 297, 180)}${linea(622, 160, 622, 180)}${linea(999, 160, 999, 180)}
      ${texto(249, 114, 38, diaLiquidacion, 13, 600)}${texto(343, 114, 54, mesLiquidacion, 13, 600)}${texto(455, 114, 52, anioLiquidacion, 13, 600)}
      ${marca(715, 101, /ENTRE_VIVOS/i.test(datos.tipoTransmision))}${texto(530, 114, 176, 'TRANSMISIÓN ENTRE VIVOS', 12)}${marca(840, 101, /SUCESION/i.test(datos.tipoTransmision))}${texto(759, 114, 76, 'SUCESIÓN', 12)}      ${texto(892, 114, 260, `NÚMERO DE TRÁMITE: ${datos.nroTramite}`, 12)}${texto(892, 132, 260, `TIPO DE TRÁMITE: ${datos.tipoTramite}`, 12)}
      ${texto(400, 134, 805, datos.nombreBeneficiario, 13, 500)}${texto(285, 154, 920, datos.domicilioBeneficiario, 12)}${texto(125, 174, 165, datos.documentoBeneficiario, 12)}${texto(454, 174, 160, datos.telefonoBeneficiario, 12)}${marca(965, 164, datos.beneficiarioNatural)}${marca(1180, 164, !datos.beneficiarioNatural)}
      ${banda(35, 176, 1205, 'DATOS DE LOS ACTUANTES EN LA OPERACIÓN', 'II')}
      ${linea(35, yCabeceraActuantes, 335, yCabeceraActuantes)}${linea(515, yCabeceraActuantes, 615, yCabeceraActuantes)}${linea(915, yCabeceraActuantes, 1095, yCabeceraActuantes)}
      ${Array.from({ length: totalFilasActuantes + 1 }, (_, i) => linea(35, yInicioFilasActuantes + i * altoFilaActuante, 1240, yInicioFilasActuantes + i * altoFilaActuante)).join('')}
      ${linea(225, yCabeceraActuantes, 225, yFinActuantes)}${linea(475, yCabeceraActuantes, 475, yFinActuantes)}${linea(625, yCabeceraActuantes, 625, yFinActuantes)}${linea(815, yCabeceraActuantes, 815, yFinActuantes)}${linea(1065, yCabeceraActuantes, 1065, yFinActuantes)}
      ${texto(130, 214, 190, 'ENAJENANTE O CEDENTE', 12, 400, 'middle')}${texto(350, 214, 250, 'DOMICILIO', 12, 400, 'middle')}${texto(550, 214, 150, 'Participación %', 11, 400, 'middle')}${texto(720, 214, 190, 'ADQUIRIENTES O CESIONARIOS', 12, 400, 'middle')}${texto(940, 214, 250, 'DOMICILIO', 12, 400, 'middle')}${texto(1152, 214, 175, 'Participación %', 11, 400, 'middle')}
      ${filasActuantes}
      ${banda(35, yFinActuantes + 4, 530, tituloSeccionIII, 'III')}${caja(607, yFinActuantes + 4, 633, 25, '#fff')}<circle cx="593" cy="${yFinActuantes + 4 + 12.5}" r="11" fill="#caa24c"/><text x="593" y="${yFinActuantes + 4 + 16}" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">IV</text>      ${texto(625, yFinActuantes + 4 + 18, 610, 'NÚMERO DE ORDEN Y/O TRÁMITE EN CASO DE RECTIFICACIÓN:', 13, 700, 'start')}${linea(607, yFinActuantes + 4, 607, yFinActuantes + 29)}
      ${
        datos.esInmueble
          ? `
      ${linea(35, yFinActuantes + 29, 565, yFinActuantes + 29)}${linea(35, yFinActuantes + 49, 565, yFinActuantes + 49)}${linea(35, yFinActuantes + 69, 565, yFinActuantes + 69)}${linea(35, yFinActuantes + 89, 565, yFinActuantes + 89)}${linea(35, yFinActuantes + 109, 565, yFinActuantes + 109)}${linea(35, yFinActuantes + 129, 565, yFinActuantes + 129)}${linea(35, yFinActuantes + 149, 565, yFinActuantes + 149)}
      ${linea(35, yFinActuantes + 29, 35, yFinActuantes + 149)}${linea(232, yFinActuantes + 29, 232, yFinActuantes + 49)}${linea(565, yFinActuantes + 29, 565, yFinActuantes + 149)}
      ${linea(148, yFinActuantes + 49, 148, yFinActuantes + 69)}${linea(261, yFinActuantes + 49, 261, yFinActuantes + 69)}${linea(432, yFinActuantes + 49, 432, yFinActuantes + 69)}
      ${linea(278, yFinActuantes + 109, 278, yFinActuantes + 149)}${linea(361, yFinActuantes + 109, 361, yFinActuantes + 129)}${linea(465, yFinActuantes + 109, 465, yFinActuantes + 129)}
      ${texto(49, yFinActuantes + 44, 65, 'URBANO', 12)}${marca(104, yFinActuantes + 31, /URBANO/i.test(datos.inmueble.zona))}${texto(148, yFinActuantes + 44, 55, 'RURAL', 12)}${marca(193, yFinActuantes + 31, /RURAL/i.test(datos.inmueble.zona))}${texto(240, yFinActuantes + 44, 151, 'Ciudad o Localidad:', 12)}${texto(390, yFinActuantes + 44, 164, datos.inmueble.localidad, 13)}
      ${texto(49, yFinActuantes + 64, 72, 'Terreno', 12)}${marca(105, yFinActuantes + 51, /TERRENO/i.test(datos.inmueble.tipo))}${texto(157, yFinActuantes + 64, 43, 'Casa', 12)}${marca(204, yFinActuantes + 51, /CASA|VIVIENDA/i.test(datos.inmueble.tipo))}${texto(269, yFinActuantes + 64, 97, 'Departamento:', 12)}${marca(365, yFinActuantes + 51, /DEPARTAMENTO/i.test(datos.inmueble.tipo))}${texto(440, yFinActuantes + 64, 50, 'Otros', 12)}${marca(496, yFinActuantes + 51, /OTRO/i.test(datos.inmueble.tipo))}
      ${texto(50, yFinActuantes + 84, 75, 'Dirección:', 12)}${texto(50, yFinActuantes + 104, 220, 'Folio Real/Tja.Prop./Testimonio:', 12)}${texto(50, yFinActuantes + 124, 220, 'Fecha de Transmisión o Enajenación', 12)}${texto(286, yFinActuantes + 124, 42, 'Día:', 12)}${texto(369, yFinActuantes + 124, 52, 'Mes:', 12)}${texto(473, yFinActuantes + 124, 52, 'Año:', 12)}${texto(50, yFinActuantes + 144, 120, 'Superficie Total:', 12)}${texto(286, yFinActuantes + 144, 160, 'Superficie Transferida:', 12)}
      ${texto(390, yFinActuantes + 44, 164, datos.inmueble.localidad, 13)}${texto(117, yFinActuantes + 84, 430, datos.inmueble.direccion, 13)}${texto(280, yFinActuantes + 104, 268, datos.inmueble.folioReal, 13)}${texto(329, yFinActuantes + 124, 30, diaHecho, 13)}${texto(415, yFinActuantes + 124, 42, mesHecho, 13)}${texto(515, yFinActuantes + 124, 45, anioHecho, 13)}${texto(180, yFinActuantes + 144, 88, datos.inmueble.superficieTotal, 12)}${texto(445, yFinActuantes + 144, 110, datos.inmueble.superficieTransferida, 12)}
      `
          : `
      ${linea(35, yFinActuantes + 29, 565, yFinActuantes + 29)}${linea(35, yFinActuantes + 29, 35, yFinActuantes + 286)}${linea(565, yFinActuantes + 29, 565, yFinActuantes + 286)}
      ${texto(49, yFinActuantes + 44, 120, 'MOTONAVE: Tipo de Casco:', 11)}${texto(190, yFinActuantes + 44, 130, esMotonave ? datos.mueble.tipoCasco : '', 12)}${linea(330, yFinActuantes + 29, 330, yFinActuantes + 49)}${texto(340, yFinActuantes + 44, 60, 'Eslora:', 11)}${texto(410, yFinActuantes + 44, 120, esMotonave ? datos.mueble.eslora : '', 12)}
      ${linea(35, yFinActuantes + 49, 565, yFinActuantes + 49)}
      ${texto(49, yFinActuantes + 64, 120, 'Mat. Construcción:', 11)}${texto(180, yFinActuantes + 64, 150, esMotonave ? datos.mueble.materialConstruccion : '', 12)}
      ${linea(35, yFinActuantes + 69, 565, yFinActuantes + 69)}
      ${texto(49, yFinActuantes + 84, 130, 'Potencia del Motor:', 11)}${texto(190, yFinActuantes + 84, 120, esMotonave ? datos.mueble.potenciaMotor : '', 12)}${linea(330, yFinActuantes + 69, 330, yFinActuantes + 89)}${texto(340, yFinActuantes + 84, 80, 'Matrícula:', 11)}${texto(430, yFinActuantes + 84, 120, esMotonave ? datos.mueble.matricula : '', 12)}
      ${linea(35, yFinActuantes + 89, 565, yFinActuantes + 89)}
      ${texto(49, yFinActuantes + 104, 120, 'AERONAVE: Marca:', 11)}${texto(180, yFinActuantes + 104, 150, esAeronave ? datos.mueble.marca : '', 12)}
      ${linea(35, yFinActuantes + 109, 565, yFinActuantes + 109)}
      ${texto(49, yFinActuantes + 124, 120, 'Modelo:', 11)}${texto(130, yFinActuantes + 124, 180, esAeronave ? datos.mueble.modelo : '', 12)}${linea(330, yFinActuantes + 109, 330, yFinActuantes + 129)}${texto(340, yFinActuantes + 124, 80, 'Matrícula:', 11)}${texto(430, yFinActuantes + 124, 120, esAeronave ? datos.mueble.matricula : '', 12)}
      ${linea(35, yFinActuantes + 129, 565, yFinActuantes + 129)}
      ${texto(49, yFinActuantes + 144, 120, 'VEHÍCULO: Tipo:', 11)}${texto(180, yFinActuantes + 144, 130, esVehiculo ? datos.mueble.tipoVehiculo : '', 12)}${linea(330, yFinActuantes + 129, 330, yFinActuantes + 149)}${texto(340, yFinActuantes + 144, 80, 'Marca:', 11)}${texto(420, yFinActuantes + 144, 120, esVehiculo ? datos.mueble.marca : '', 12)}
      ${linea(35, yFinActuantes + 149, 565, yFinActuantes + 149)}
      ${texto(49, yFinActuantes + 164, 120, 'Modelo:', 11)}${texto(130, yFinActuantes + 164, 180, esVehiculo ? datos.mueble.modelo : '', 12)}${linea(330, yFinActuantes + 149, 330, yFinActuantes + 169)}${texto(340, yFinActuantes + 164, 80, 'Cilindrada:', 11)}${texto(430, yFinActuantes + 164, 120, esVehiculo ? datos.mueble.cilindrada : '', 12)}
      ${linea(35, yFinActuantes + 169, 565, yFinActuantes + 169)}
      ${texto(49, yFinActuantes + 184, 120, 'Procedencia:', 11)}${texto(150, yFinActuantes + 184, 160, esMotonave || esAeronave || esVehiculo ? datos.mueble.procedencia : '', 12)}${linea(330, yFinActuantes + 169, 330, yFinActuantes + 189)}${texto(340, yFinActuantes + 184, 90, 'N° de Placa:', 11)}${texto(440, yFinActuantes + 184, 110, esMotonave || esAeronave || esVehiculo ? datos.mueble.placa : '', 12)}
      ${banda(35, yFinActuantes + 189, 530, 'CUOTAS CAPITAL, OTROS BIENES MUEBLES Y DERECHOS (Sujeto a registro)')}
      ${caja(35, yFinActuantes + 217, 530, 20)}${!esMotonave && !esAeronave && !esVehiculo ? texto(45, yFinActuantes + 231, 510, datos.mueble.descripcion, 11) : ''}
      ${linea(35, yFinActuantes + 237, 565, yFinActuantes + 237)}
      ${texto(49, yFinActuantes + 249, 220, 'Fecha de Transmisión o Enajenación', 11)}${texto(278, yFinActuantes + 249, 42, 'Día:', 11)}${texto(361, yFinActuantes + 249, 52, 'Mes:', 11)}${texto(465, yFinActuantes + 249, 52, 'Año:', 11)}
      ${texto(329, yFinActuantes + 249, 30, diaHecho, 12)}${texto(415, yFinActuantes + 249, 42, mesHecho, 12)}${texto(515, yFinActuantes + 249, 45, anioHecho, 12)}
      ${linea(35, yFinActuantes + 255, 565, yFinActuantes + 255)}
      ${linea(35, yFinActuantes + 286, 565, yFinActuantes + 286)}${linea(211, yFinActuantes + 255, 211, yFinActuantes + 286)}${linea(378, yFinActuantes + 255, 378, yFinActuantes + 286)}
      ${texto(51, yFinActuantes + 265, 140, 'Ascendientes,', 12)}${texto(51, yFinActuantes + 279, 140, 'descendientes y cónyuges (1%)', 11)}${marca(183, yFinActuantes + 269, datos.alicuota <= 1)}
      ${texto(222, yFinActuantes + 265, 140, 'Hermanos y sus', 12)}${texto(222, yFinActuantes + 279, 140, 'descendientes (10%)', 11)}${marca(350, yFinActuantes + 269, datos.alicuota > 1 && datos.alicuota <= 10)}
      ${texto(389, yFinActuantes + 265, 140, 'Otros Colaterales y', 12)}${texto(389, yFinActuantes + 279, 140, 'Transmisiones Gratuitas (20%)', 10)}${marca(517, yFinActuantes + 269, datos.alicuota > 10)}
      `
      }
      ${
        datos.esInmueble
          ? `
      ${banda(35, yFinActuantes + 149, 530, 'ALÍCUOTAS DEL IMPUESTO')}
      ${linea(35, yFinActuantes + 173, 565, yFinActuantes + 173)}${linea(35, yFinActuantes + 226, 565, yFinActuantes + 226)}${linea(211, yFinActuantes + 173, 211, yFinActuantes + 226)}${linea(378, yFinActuantes + 173, 378, yFinActuantes + 226)}
      ${texto(51, yFinActuantes + 191, 145, 'Ascendientes,', 12)}${texto(51, yFinActuantes + 206, 145, 'descendientes y', 12)}${texto(51, yFinActuantes + 220, 145, 'cónyuges (1%)', 12)}${marca(185, yFinActuantes + 203, datos.alicuota <= 1)}
      ${texto(222, yFinActuantes + 191, 150, 'Hermanos y sus', 12)}${texto(222, yFinActuantes + 206, 150, 'descendientes (10%)', 12)}${marca(352, yFinActuantes + 203, datos.alicuota > 1 && datos.alicuota <= 10)}
      ${texto(389, yFinActuantes + 191, 160, 'Otros Colaterales y', 12)}${texto(389, yFinActuantes + 206, 160, 'Transmisiones Gratuitas', 12)}${texto(389, yFinActuantes + 220, 130, '(20%)', 12)}${marca(517, yFinActuantes + 203, datos.alicuota > 10)}
      `
          : ''
      }
${bloqueFirma}
      ${caja(573, 425, 287, 25, '#caa24c')}
      <circle cx="590" cy="437.5" r="11" fill="#caa24c" stroke="#fff" stroke-width="2"/><text x="590" y="440" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">V</text>
      ${texto(730, 441, 270, 'LIQUIDACIÓN DEL IMPUESTO A PAGAR', 13, 700, 'middle')}${caja(860, 425, 140, 25, '#caa24c')}${texto(930, 442, 130, 'IMPORTES', 14, 700, 'middle')}
      ${texto(579, 542, 260, 'PAGOS A CUENTA', 11, 700)}${texto(579, 582, 280, 'LIQUIDACIÓN DE LA DEUDA TRIBUTARIA (*)', 11, 700)}
      ${Array.from({ length: 14 }, (_, i) => linea(573, 450 + i * 19.76, 1000, 450 + i * 19.76)).join('')}${linea(860, 450, 860, 510)}${linea(860, 530, 860, 550)}${linea(860, 570, 860, 707)}      ${linea(573, 450, 573, 707)}${''}
      ${bloqueQr}
      ${cuerpoTabla}
      ${texto(579, 738, 70, 'Son:', 12)}${linea(611, 740, 998, 740)}${texto(1000, 738, 60, 'Bolivianos.', 12, 400, 'end')}${texto(615, 735, 380, `${numeroEnLetras(datos.totalPagar)} ${String(Math.round((Math.abs(datos.totalPagar) % 1) * 100)).padStart(2, '0')}/100`, 10)}
      ${texto(579, 761, 110, 'Observaciones:', 12)}${linea(668, 763, 1000, 763)}${texto(670, 761, 322, datos.observaciones, 11)}
            ${linea(573, 421, 573, 707)}
      ${bloquePie}
    </g></svg>`;
    return svg;
  }

  async construir(
    datos: DatosFormularioDeclaracionPdf,
    modo: 'normal' | 'verificacion' | 'borrador' = 'normal',
  ): Promise<string> {
    const esc = (valor: unknown) =>
      String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const svg = await this.construirSvg(datos, modo);
    const numeroFormulario = datos.esInmueble ? '01' : '02';
    const tituloFormulario = datos.esInmueble
      ? 'Formulario 01'
      : 'Formulario 02';
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tituloFormulario} · ${esc(datos.nroTramite)}</title><style id="page-size">@page{size:330mm 216mm;margin:0}</style><style>*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font-family:Arial,Helvetica,sans-serif;width:100%;height:100%;overflow:hidden}.hoja{width:100%;height:100%;margin:0;padding:0;display:flex;align-items:center;justify-content:center;overflow:hidden}svg{display:block;width:100%;height:100%;max-height:100%;object-fit:contain;preserveAspectRatio:xMidYMid meet}@media print{html,body{width:100%;height:100%;margin:0;padding:0;overflow:hidden}.hoja{width:100%;height:100%;margin:0;padding:0;display:flex;align-items:center;justify-content:center;overflow:hidden}.hoja svg{width:100%!important;height:100%!important;max-height:none!important}header,footer,nav{display:none!important}}</style></head><body><main class="hoja">${svg}</main></body></html>`;
  }
}
