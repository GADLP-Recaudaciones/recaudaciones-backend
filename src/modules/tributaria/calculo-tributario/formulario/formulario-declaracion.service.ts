import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { CalculoTributario } from '../entities/calculo-tributario.entity';
import { Transmision } from '../../transmision/entities/transmision.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { SujetoTransmision } from '../../sujeto-transmision/entities/sujeto-transmision.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { FormularioDeclaracionHtmlBuilder } from './dibujo/formulario-declaracion-html.builder';
import { FormularioDeclaracionPdfBuilder } from './dibujo/formulario-declaracion-pdf.builder';
import { DatosFormularioDeclaracionPdf } from './formulario-declaracion.types';
import { generarQrBuffer } from '../util/qr.util';
import { fechaFormatoBoliviano } from '../util/formulario-fechas.util';
import { readFileSync } from 'fs';
import { isAbsolute, join, relative, resolve, sep } from 'path';
import { mkdir, readFile, unlink, writeFile } from 'fs/promises';
import { randomUUID } from 'crypto';
import { PDFDocument as PDFLibDocument } from 'pdf-lib';
import {
  FORMULARIO_DISENO,
  FormularioHtmlPdfService,
} from './dibujo/formulario-html-pdf.service';
import { Formulario01PdfService } from './puntos/formulario-01-pdf.service';
import { Formulario02PdfService } from './puntos/formulario-02-pdf.service';
import PDFDocument from 'pdfkit';
import SVGtoPDF from 'svg-to-pdfkit';
import {
  nombreArchivoFormulario,
  obtenerCarpetaFormularios,
  obtenerRutaRelativaFormulario,
} from './util/formulario-declaracion-path.util';

@Injectable()
export class FormularioDeclaracionService {
  constructor(
    @InjectRepository(CalculoTributario)
    private readonly calculoRepository: Repository<CalculoTributario>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,
    @InjectRepository(SujetoTransmision)
    private readonly sujetoRepository: Repository<SujetoTransmision>,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    private readonly htmlBuilder: FormularioDeclaracionHtmlBuilder,
    private readonly pdfBuilder: FormularioDeclaracionPdfBuilder,
    private readonly htmlPdf: FormularioHtmlPdfService,
    private readonly formulario01PdfService: Formulario01PdfService,
    private readonly formulario02PdfService: Formulario02PdfService,
  ) {}

  async generarHtml(
    transmisionId: string,
    esVerificacion = false,
  ): Promise<string> {
    const datos = await this.armarDatos(transmisionId);
    return this.htmlBuilder.construir(
      datos,
      esVerificacion ? 'verificacion' : 'normal',
    );
  }

  async generarPdfOficio(
    transmisionId: string,
  ): Promise<{ numero: string; buffer: Buffer }> {
    const datos = await this.armarDatos(transmisionId);
    const logo = readFileSync(
      join(process.cwd(), 'src', 'assets', 'logo-simple.png'),
    );
    const escudo = readFileSync(
      join(process.cwd(), 'src', 'assets', 'logo-gadlp.png'),
    );
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
    const urlVerificacion = `${frontendUrl}/verificacion/${datos.transmisionId}`;
    const qr = await generarQrBuffer(urlVerificacion);
    const buffer = await this.pdfBuilder.construir(datos, {
      logo,
      escudo,
      qr,
      fechaImpresion: fechaFormatoBoliviano(new Date()),
    });
    return { numero: datos.nroTramite, buffer };
  }
  async generarYGuardarPdfOficio(
    transmisionId: string,
    borrador = false,
  ): Promise<{ rutaRelativa: string; numero: string }> {
    const datos = await this.armarDatos(transmisionId, borrador);
    const svg = await this.htmlBuilder.construirSvg(
      datos,
      borrador ? 'borrador' : 'normal',
    );
    const ancho = 330 * (72 / 25.4);
    const alto = 216 * (72 / 25.4);
    const doc = new PDFDocument({
      size: [ancho, alto],
      margin: 0,
      autoFirstPage: true,
    });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    const buffer = await new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      try {
        SVGtoPDF(doc, svg, 0, 0, {
          width: ancho,
          height: alto,
          preserveAspectRatio: 'xMidYMid meet',
        });
        doc.end();
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
    const nombreArchivo = nombreArchivoFormulario(
      datos.esInmueble,
      datos.transmisionId,
    );
    const carpeta = obtenerCarpetaFormularios(datos.nroTramite);
    await mkdir(carpeta, { recursive: true });
    const rutaAbsoluta = join(carpeta, nombreArchivo);
    await writeFile(rutaAbsoluta, buffer, { flag: 'w' });
    return {
      rutaRelativa: obtenerRutaRelativaFormulario(
        datos.nroTramite,
        nombreArchivo,
      ),
      numero: datos.nroTramite,
    };
  }

  private async generarPdfHtml(transmisionId: string): Promise<Buffer> {
    const html = await this.generarHtml(transmisionId, true);
    return this.htmlPdf.convertir(html);
  }

  async generarPdfPuntos(transmisionId: string): Promise<Buffer> {
    const transmision = await this.cargarTransmision(transmisionId);
    const datos =
      await this.obtenerDatosFormularioDeclaracionPdf(transmisionId);
    return transmision.inmueble
      ? this.formulario01PdfService.generarFormularioDeclaracionPdf(
          transmisionId,
          datos,
        )
      : this.formulario02PdfService.generarFormularioDeclaracionPdf(
          transmisionId,
          datos,
        );
  }

  private resolverArchivoPdf(ruta: string): string {
    const base = resolve(process.cwd(), 'uploads', 'tributaria');
    const archivo = resolve(process.cwd(), ruta);
    const relativa = relative(base, archivo);
    if (
      !relativa ||
      relativa === '..' ||
      relativa.startsWith(`..${sep}`) ||
      isAbsolute(relativa)
    ) {
      throw new BadRequestException(
        'La ruta del formulario guardado no es válida.',
      );
    }
    return archivo;
  }

  async leerPdfGuardado(transmisionId: string): Promise<Buffer> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!transmision?.archivo_pdf) {
      throw new NotFoundException(
        'El formulario PDF todavía no está guardado.',
      );
    }
    try {
      return await readFile(this.resolverArchivoPdf(transmision.archivo_pdf));
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new NotFoundException(
        'El archivo PDF guardado no está disponible.',
      );
    }
  }

  async asegurarPdfGuardado(
    transmisionId: string,
    idUsuario: string,
  ): Promise<Buffer> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!transmision) {
      throw new NotFoundException('No se encontró la transmisión tributaria.');
    }
    const rutaAnterior = transmision.archivo_pdf;
    if (rutaAnterior) {
      const anterior = await this.leerPdfGuardado(transmisionId);
      const documento = await PDFLibDocument.load(anterior);
      if (documento.getSubject() === FORMULARIO_DISENO) return anterior;
      // Los PDF anteriores podían contener solo los datos, sin el formulario de fondo.
      // Se conserva el archivo anterior y se enlaza la versión corregida.
    }

    const pdf = await this.generarPdfHtml(transmisionId);
    const carpeta = resolve(
      process.cwd(),
      'uploads',
      'tributaria',
      'formularios',
    );
    await mkdir(carpeta, { recursive: true });
    const ruta = `uploads/tributaria/formularios/${transmisionId}-${randomUUID()}.pdf`;
    const archivo = this.resolverArchivoPdf(ruta);
    await writeFile(archivo, pdf, { flag: 'wx' });
    try {
      const resultado = await this.transmisionRepository.update(
        {
          id: transmisionId,
          archivo_pdf: rutaAnterior ?? IsNull(),
          estado: 'ACTIVO',
        },
        { archivo_pdf: ruta, _user_update: idUsuario, updatedAt: new Date() },
      );
      if (resultado.affected) return pdf;
    } catch (error) {
      await unlink(archivo).catch(() => undefined);
      throw error;
    }
    // Otra solicitud pudo guardar el formulario mientras se generaba.
    await unlink(archivo).catch(() => undefined);
    return this.leerPdfGuardado(transmisionId);
  }

  private async cargarTransmision(
    transmisionId: string,
    permitirPagoConfirmado = false,
  ): Promise<Transmision> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        tramite: {
          tipo_tramite: true,
          personas: {
            persona_natural: true,
            persona_juridica: true,
          },
        },
        subtipo_tramite: true,
        inmueble: { municipio: { provincia: true } },
        mueble: true,
      },
    });
    if (!transmision)
      throw new NotFoundException('No se encontró la transmisión tributaria.');
    if (
      !permitirPagoConfirmado &&
      transmision.tramite.estado_tramite !== 'FINALIZADO'
    )
      throw new BadRequestException(
        'El formulario estará disponible cuando el trámite esté FINALIZADO.',
      );
    if (!transmision.inmueble && !transmision.mueble)
      throw new BadRequestException(
        'Registre el bien transmitido antes de imprimir la declaración jurada.',
      );
    return transmision;
  }

  private async cargarCalculo(
    transmisionId: string,
    conUsuario = true,
  ): Promise<CalculoTributario> {
    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        alicuota: true,
        ...(conUsuario ? { usuario: true } : {}),
      },
      order: { fecha_calculo: 'DESC' },
    });
    if (!calculo)
      throw new BadRequestException(
        'No se encontró la liquidación tributaria asociada al trámite.',
      );
    return calculo;
  }

  private async validarPagoOExencion(
    transmision: Transmision,
    calculo: CalculoTributario,
    permitirBorrador = false,
  ): Promise<{ exencionValida: boolean; pago: Pago | null }> {
    const titularExento = transmision.tramite.personas?.some(
      (persona) =>
        persona.titular &&
        persona.estado === 'ACTIVO' &&
        !persona.deleted_at &&
        Boolean(persona.persona_juridica_id),
    );
    const exencionValida =
      titularExento &&
      calculo.parametros_aplicados?.es_exencion === true &&
      calculo.parametros_aplicados?.contribuyente === 'JURIDICA' &&
      Number(calculo.exencion) === 100 &&
      Number(calculo.total_pagar) === 0;
    const pago = await this.pagoRepository.findOne({
      where: {
        tramite_id: transmision.tramite_id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { cuenta_bancaria: true },
      order: { created_at: 'DESC' },
    });
    if (
      !permitirBorrador &&
      (!pago || pago.estado_pago !== 'PAGADO') &&
      !exencionValida
    )
      throw new BadRequestException(
        'El formulario estará disponible cuando el pago figure como PAGADO o la exención jurídica esté registrada.',
      );
    return { exencionValida, pago };
  }

  private async armarDatos(
    transmisionId: string,
    permitirBorrador = false,
  ): Promise<DatosFormularioDeclaracionPdf> {
    const transmision = await this.cargarTransmision(
      transmisionId,
      permitirBorrador,
    );
    const calculo = await this.cargarCalculo(transmisionId);
    await this.validarPagoOExencion(transmision, calculo, permitirBorrador);

    const sujetos = await this.sujetoRepository.find({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { persona_natural: true, persona_juridica: true },
      order: { createdAt: 'ASC' },
    });

    const titular =
      transmision.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;
    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;

    const nombrePersona = (
      persona: typeof personaNatural,
      juridica: typeof personaJuridica,
    ): string =>
      persona
        ? [
            persona.nombres,
            persona.apellido_paterno,
            persona.apellido_materno,
            persona.apellido_casada,
          ]
            .filter(Boolean)
            .join(' ')
        : (juridica?.razon_social ?? '');
    const documentoPersona = (
      persona: typeof personaNatural,
      juridica: typeof personaJuridica,
    ): string =>
      persona
        ? `${persona.tipo_documento ?? 'CI'} ${persona.numero_documento ?? ''}${persona.complemento ? `-${persona.complemento}` : ''} ${persona.expedido ?? ''}`.trim()
        : juridica?.nit
          ? `NIT ${juridica.nit}`
          : '';

    const nombreBeneficiarios = nombrePersona(personaNatural, personaJuridica);
    const documentoBeneficiarios = documentoPersona(
      personaNatural,
      personaJuridica,
    );
    const beneficiarioNatural = personaNatural;
    const beneficiarioJuridico = personaJuridica;

    const fecha = (valor: string | Date | null | undefined) =>
      fechaFormatoBoliviano(valor).replace(/-/g, '/');
    const parametro = (nombre: string, alternativo: unknown = 0) =>
      calculo.parametros_aplicados[nombre] ?? alternativo;
    const alicuota = Number(
      calculo.alicuota_aplicada ?? calculo.alicuota?.porcentaje ?? 0,
    );
    const tipoTransmision = String(
      calculo.parametros_aplicados.tipo_transmision ?? '',
    );
    const actores = (rol: 'cedente' | 'adquirente') =>
      sujetos
        .filter((sujeto) =>
          rol === 'cedente'
            ? /ENAJEN|CEDENTE|TRANSMITENTE|VENDEDOR/i.test(sujeto.rol)
            : /ADQUI|CESIONARIO|RECEPTOR|BENEFICIARIO|COMPRADOR/i.test(
                sujeto.rol,
              ),
        )
        .map((sujeto) => ({
          nombre: nombrePersona(
            sujeto.persona_natural,
            sujeto.persona_juridica,
          ),
          domicilio:
            sujeto.persona_natural?.domicilio ??
            sujeto.persona_juridica?.domicilio ??
            '',
          participacion:
            sujeto.participacion == null ? '' : `${sujeto.participacion}%`,
        }));

    const inmueble = transmision.inmueble;
    const mueble = transmision.mueble;

    return {
      nroTramite: transmision.tramite.nro_tramite,
      tipoTramite: transmision.tramite.tipo_tramite.nombre,
      transmisionId: transmision.id,
      fechaLiquidacion: fecha(
        transmision.fecha_liquidacion ?? calculo.fecha_calculo,
      ),
      tipoTransmision,
      nombreBeneficiario: nombreBeneficiarios,
      domicilioBeneficiario:
        beneficiarioNatural?.domicilio ??
        beneficiarioJuridico?.domicilio ??
        personaNatural?.domicilio ??
        personaJuridica?.domicilio ??
        '',
      documentoBeneficiario: documentoBeneficiarios,
      telefonoBeneficiario:
        beneficiarioNatural?.telefono ??
        beneficiarioJuridico?.telefono ??
        personaNatural?.telefono ??
        personaJuridica?.telefono ??
        '',
      beneficiarioNatural: Boolean(personaNatural),
      usuarioGenerador: calculo.usuario?.username ?? '',
      cedentes: actores('cedente'),
      adquirentes: actores('adquirente'),
      esInmueble: Boolean(inmueble),
      inmueble: {
        zona: (inmueble?.ambito ?? inmueble?.zona ?? '').toUpperCase(),
        localidad: inmueble?.localidad ?? inmueble?.municipio?.nombre ?? '',
        tipo: (inmueble?.tipo_inmueble ?? '').toUpperCase(),
        direccion: inmueble?.direccion ?? '',
        folioReal: inmueble?.folio_real ?? '',
        fechaTransmision: fecha(transmision.fecha_hecho_generador),
        superficieTotal:
          `${inmueble?.superficie_total ?? ''} ${inmueble?.unidad_medida ?? ''}`.trim(),
        superficieTransferida:
          `${transmision.superficie_trans ?? inmueble?.superficie_transferida ?? ''} ${inmueble?.unidad_medida ?? ''}`.trim(),
      },
      mueble: {
        tipoBien: mueble?.tipo_bien ?? '',
        numeroMueble: mueble?.numero_mueble ?? '',
        descripcion: mueble?.descripcion ?? '',
        matricula: mueble?.matricula ?? '',
        marca: mueble?.marca ?? '',
        modelo: mueble?.modelo ?? '',
        anio: mueble?.anio == null ? '' : String(mueble.anio),
        placa: mueble?.placa ?? '',
        eslora: mueble?.eslora == null ? '' : String(mueble.eslora),
        materialConstruccion: mueble?.material_construccion ?? '',
        potenciaMotor:
          mueble?.potencia_motor == null ? '' : String(mueble.potencia_motor),
        cilindrada: mueble?.cilindrada == null ? '' : String(mueble.cilindrada),
        procedencia: mueble?.procedencia ?? '',
        fechaTransmision: fecha(transmision.fecha_hecho_generador),
        tipoCasco: mueble?.tipo_casco ?? '',
        tipoVehiculo: mueble?.tipo_vehiculo ?? '',
      },
      alicuota,
      baseDeclarada: Number(transmision.base_imponible_dec ?? 0),
      baseActualizada: Number(transmision.base_imponible_doc ?? 0),
      impuestoDeterminado: Number(calculo.tributo_omitido ?? 0),
      exencion: Number(calculo.exencion ?? 0),
      pagosCuenta: Number(calculo.pago_a_cuenta ?? 0),
      tributoOmitido: Number(calculo.tributo_omitido ?? 0),
      otrosAccesorios: Number(parametro('otros_accesorios', 0)),
      intereses: Number(calculo.intereses ?? 0),
      multa: Number(calculo.multa ?? 0),
      deudaUfv: Number(calculo.deuda_tributaria ?? 0),
      totalPagar: Number(calculo.total_pagar ?? 0),
      observaciones: transmision.observaciones ?? '',
    };
  }

  async obtenerDatosFormularioDeclaracionPdf(
    transmisionId: string,
    permitirPagoConfirmado = false,
  ) {
    const transmision = await this.cargarTransmision(
      transmisionId,
      permitirPagoConfirmado,
    );
    const calculo = await this.cargarCalculo(transmisionId);
    await this.validarPagoOExencion(transmision, calculo);

    const sujetos = await this.sujetoRepository.find({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { persona_natural: true, persona_juridica: true },
      order: { createdAt: 'ASC' },
    });

    const titular =
      transmision.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;
    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;

    const nombrePersona = (
      persona: typeof personaNatural,
      juridica: typeof personaJuridica,
    ): string =>
      persona
        ? [
            persona.nombres,
            persona.apellido_paterno,
            persona.apellido_materno,
            persona.apellido_casada,
          ]
            .filter(Boolean)
            .join(' ')
        : (juridica?.razon_social ?? '');
    const documentoPersona = (
      persona: typeof personaNatural,
      juridica: typeof personaJuridica,
    ): string =>
      persona
        ? `${persona.tipo_documento ?? 'CI'} ${persona.numero_documento ?? ''}${persona.complemento ? `-${persona.complemento}` : ''} ${persona.expedido ?? ''}`.trim()
        : juridica?.nit
          ? `NIT ${juridica.nit}`
          : '';

    // Beneficiario: se toma de tramite.personas (TramitePersona), no de SujetoTransmision.
    const personasTramite = (transmision.tramite.personas ?? []).filter(
      (persona) => persona.estado === 'ACTIVO' && !persona.deleted_at,
    );

    const beneficiariosTramite = personasTramite.length
      ? personasTramite
      : titular
        ? [titular]
        : [];

    const nombreBeneficiarios = beneficiariosTramite
      .map((persona) =>
        nombrePersona(persona.persona_natural, persona.persona_juridica),
      )
      .filter(Boolean)
      .join(' / ');

    const documentoBeneficiarios = beneficiariosTramite
      .map((persona) =>
        documentoPersona(persona.persona_natural, persona.persona_juridica),
      )
      .filter(Boolean)
      .join(' / ');

    const beneficiarioNatural =
      beneficiariosTramite.find((persona) => persona.persona_natural)
        ?.persona_natural ?? null;

    const beneficiarioJuridico =
      beneficiariosTramite.find((persona) => persona.persona_juridica)
        ?.persona_juridica ?? null;

    const tipoContribuyente =
      (beneficiarioNatural ?? (!beneficiariosTramite.length && personaNatural))
        ? 'PERSONA NATURAL / EMPRESA UNIPERSONAL'
        : 'PERSONA JURÍDICA';

    const inmueble = transmision.inmueble;
    const mueble = transmision.mueble;
    const fechaLiquidacion =
      transmision.fecha_liquidacion ?? calculo.fecha_calculo;
    const fechaHechoGenerador = transmision.fecha_hecho_generador;

    const partesFecha = (valor: string | Date | null | undefined) => {
      if (!valor) return { dia: '', mes: '', anio: '' };
      const fecha = fechaFormatoBoliviano(valor);
      const [dia = '', mesNumero = '', anio = ''] = fecha.split('-');
      const meses = [
        'ENERO',
        'FEBRERO',
        'MARZO',
        'ABRIL',
        'MAYO',
        'JUNIO',
        'JULIO',
        'AGOSTO',
        'SEPTIEMBRE',
        'OCTUBRE',
        'NOVIEMBRE',
        'DICIEMBRE',
      ];
      const mes = meses[Number(mesNumero) - 1] ?? mesNumero;
      return { dia, mes, anio };
    };
    const dinero = (valor: unknown): string => {
      const numero = Number(valor ?? 0);
      const monto = Number.isFinite(numero) ? numero : 0;
      return `Bs ${new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(monto)}`;
    };
    const parametro = (nombre: string, alternativo: unknown = 0) =>
      calculo.parametros_aplicados[nombre] ?? alternativo;
    const tipoTransmision = String(
      calculo.parametros_aplicados.tipo_transmision ?? '',
    );
    const alicuota = Number(
      calculo.alicuota_aplicada ?? calculo.alicuota?.porcentaje ?? 0,
    );
    const actores = (rol: 'ENAJENANTE' | 'ADQUIRIENTE') => {
      const grupo = sujetos.filter((sujeto) =>
        rol === 'ENAJENANTE'
          ? /ENAJEN|CEDENTE|TRANSMITENTE|VENDEDOR/i.test(sujeto.rol)
          : /ADQUI|CESIONARIO|RECEPTOR|BENEFICIARIO|COMPRADOR/i.test(
              sujeto.rol,
            ),
      );
      return grupo.slice(0, 5).map((sujeto) => ({
        nombre: nombrePersona(sujeto.persona_natural, sujeto.persona_juridica),
        domicilio:
          sujeto.persona_natural?.domicilio ??
          sujeto.persona_juridica?.domicilio ??
          '',
        participacion:
          sujeto.participacion === null || sujeto.participacion === undefined
            ? ''
            : `${sujeto.participacion}%`,
      }));
    };
    const fechaLiquidacionPartes = partesFecha(fechaLiquidacion);
    const fechaHechoPartes = partesFecha(fechaHechoGenerador);
    const enajenantes = actores('ENAJENANTE');
    const adquirientes = actores('ADQUIRIENTE');

    const camposComunes: Record<string, string> = {
      fecha_liquidacion_dia: fechaLiquidacionPartes.dia,
      fecha_liquidacion_mes: fechaLiquidacionPartes.mes,
      fecha_liquidacion_anio: fechaLiquidacionPartes.anio,
      numero_tramite: transmision.tramite.nro_tramite ?? '',
      tipo_tramite: transmision.tramite.tipo_tramite?.nombre ?? '',
      beneficiario_nombre: nombreBeneficiarios,
      beneficiario_domicilio:
        beneficiarioNatural?.domicilio ?? beneficiarioJuridico?.domicilio ?? '',
      beneficiario_ci_nit: documentoBeneficiarios,
      beneficiario_telefono:
        beneficiarioNatural?.telefono ?? beneficiarioJuridico?.telefono ?? '',
      check_sucesion: /SUCESION/i.test(tipoTransmision) ? 'X' : '',
      check_transmision_entre_vivos: /ENTRE_VIVOS/i.test(tipoTransmision)
        ? 'X'
        : '',
      check_persona_natural: tipoContribuyente.startsWith('PERSONA NATURAL')
        ? 'X'
        : '',
      check_persona_juridica:
        tipoContribuyente === 'PERSONA JURÍDICA' ? 'X' : '',
      pagos_a_cuenta_realizados_declaracion_jurada: dinero(
        calculo.pago_a_cuenta,
      ),
      liquidacion_deuda_tributaria: dinero(calculo.deuda_tributaria),
      qr: [
        `TRAMITE: ${transmision.tramite.nro_tramite ?? ''}`,
        `BENEFICIARIO: ${nombreBeneficiarios}`,
        `DOCUMENTO: ${documentoBeneficiarios}`,
        `FECHA: ${fechaFormatoBoliviano(fechaHechoGenerador)}`,
        `TOTAL: ${dinero(calculo.total_pagar)}`,
      ].join('\n'),
      base_imponible_declarada: dinero(transmision.base_imponible_dec),
      base_imponible_actualizada: dinero(transmision.base_imponible_doc ?? 0),
      impuesto_determinado: dinero(calculo.tributo_omitido),
      exencion: dinero(calculo.exencion),
      pago_a_cuenta: dinero(calculo.pago_a_cuenta),
      tributo_omitido: dinero(calculo.tributo_omitido),
      otros_accesorios: dinero(parametro('otros_accesorios', 0)),
      intereses: dinero(calculo.intereses),
      multa: dinero(calculo.multa),
      total_deuda_tributaria: dinero(calculo.deuda_tributaria),
      total_pagar_bolivianos: dinero(calculo.total_pagar),
      transmisin_vivos: /ENTRE_VIVOS/i.test(tipoTransmision) ? 'X' : '',
      mueble_fecha_dia: fechaHechoPartes.dia,
      mueble_fecha_mes: fechaHechoPartes.mes,
      mueble_fecha_anio: fechaHechoPartes.anio,
      observaciones: transmision.observaciones ?? '',
      check_alicuota_30: alicuota > 10 ? 'X' : '',
      check_alicuota_10: alicuota > 1 && alicuota <= 10 ? 'X' : '',
      check_alicuota_1: alicuota <= 1 ? 'X' : '',
      Qr: '',
    };

    const camposActores: Record<string, string> = {};
    enajenantes.forEach((actor, index) => {
      const i = index + 1;
      // Formulario 02 (mueble)
      camposActores[`EnajenanteA_${i}`] = actor.nombre;
      camposActores[`DomicilioA_${i}`] = actor.domicilio;
      camposActores[`ParticipacionA_${i}`] = actor.participacion;
      // Formulario 01 (inmueble)
      camposActores[`Enajente_cedente_${i}`] = actor.nombre;
      camposActores[`DonicilioA_${i}`] = actor.domicilio;
    });

    adquirientes.forEach((actor, index) => {
      const i = index + 1;
      // Formulario 02 (mueble)
      camposActores[`AdquirenteB_${i}`] = actor.nombre;
      camposActores[`DomicilioB_${i}`] = actor.domicilio;
      camposActores[`ParticipacionB_${i}`] = actor.participacion;
      // Formulario 01 (inmueble)
      camposActores[`Adquirientes_cesionario_${i}`] = actor.nombre;
      camposActores[`DonicilioB_${i}`] = actor.domicilio;
    });
    const camposInmueble: Record<string, string> = inmueble
      ? {
          check_urbano: /URBANO/.test((inmueble.zona ?? '').toUpperCase())
            ? 'X'
            : '',
          check_rural: /RURAL/.test((inmueble.zona ?? '').toUpperCase())
            ? 'X'
            : '',
          inmueble_ciudad_localidad: [
            inmueble.municipio?.nombre,
            inmueble.localidad,
            inmueble.zona,
          ]
            .filter(Boolean)
            .join(' / '),
          check_terreno: /TERRENO/.test(
            (inmueble.tipo_inmueble ?? '').toUpperCase(),
          )
            ? 'X'
            : '',
          check_casa: /CASA|VIVIENDA/.test(
            (inmueble.tipo_inmueble ?? '').toUpperCase(),
          )
            ? 'X'
            : '',
          check_departamento: /DEPARTAMENTO/i.test(
            (inmueble.tipo_inmueble ?? '').toUpperCase(),
          )
            ? 'X'
            : '',
          check_otros:
            (inmueble.tipo_inmueble ?? '') &&
            !/TERRENO|CASA|VIVIENDA|DEPARTAMENTO/i.test(
              inmueble.tipo_inmueble ?? '',
            )
              ? 'X'
              : '',
          inmueble_direccion: inmueble.direccion ?? '',
          inmueble_folio_real: inmueble.folio_real ?? '',
          inmueble_fecha_dia: fechaHechoPartes.dia,
          inmueble_fecha_mes: fechaHechoPartes.mes,
          inmueble_fecha_anio: fechaHechoPartes.anio,
          inmueble_superficie_total:
            inmueble.superficie_total == null
              ? ''
              : `${inmueble.superficie_total} ${inmueble.unidad_medida ?? 'm²'}`,
          inmueble_superficie_transferida:
            (transmision.superficie_trans ?? inmueble.superficie_transferida) ==
            null
              ? ''
              : `${transmision.superficie_trans ?? inmueble.superficie_transferida} ${inmueble.unidad_medida ?? 'm²'}`,
          numero_rectificacion: transmision.tramite.nro_tramite ?? '',
        }
      : {};
    const tipoMueble = (mueble?.tipo_bien ?? '').toUpperCase();
    const esNave =
      /MOTONAVE|NAVE|EMBARCACI/.test(tipoMueble) &&
      !/AERONAVE/.test(tipoMueble);
    const esAeronave = /AERONAVE|AERONAV|AVION|HELICOPTERO/.test(tipoMueble);
    const esVehiculo = !esNave && !esAeronave;
    const camposMuebleBase: Record<string, string> = mueble
      ? {
          mueble_tipo: mueble.tipo_bien ?? '',
          mueble_descripcion: mueble.descripcion ?? '',
          mueble_marca: mueble.marca ?? '',
          mueble_modelo: mueble.modelo ?? '',
          mueble_placa: mueble.placa ?? '',
          mueble_matricula: mueble.matricula ?? '',
          mueble_numero_mueble: mueble.numero_mueble ?? '',
          mueble_tipo_casco: esNave ? (mueble.tipo_casco ?? '') : '',
          mueble_eslora: esNave ? (mueble.eslora ?? '') : '',
          mueble_material_construccion: esNave
            ? (mueble.material_construccion ?? '')
            : '',
          mueble_potencia_motor: esNave ? (mueble.potencia_motor ?? '') : '',
          mueble_matricula_nautica: esNave ? (mueble.matricula ?? '') : '',
          mueble_marca_aeronave: esAeronave ? (mueble.marca ?? '') : '',
          mueble_modelo_aeronave: esAeronave ? (mueble.modelo ?? '') : '',
          mueble_matricula_aeronave: esAeronave ? (mueble.matricula ?? '') : '',
          mueble_tipo_vehiculo: esVehiculo
            ? (mueble.tipo_vehiculo ?? mueble.tipo_bien ?? '')
            : '',
          mueble_marca_vehiculo: esVehiculo ? (mueble.marca ?? '') : '',
          mueble_modelo_vehiculo: esVehiculo ? (mueble.modelo ?? '') : '',
          mueble_cilindrada: esVehiculo ? (mueble.cilindrada ?? '') : '',
          mueble_procedencia: esVehiculo ? (mueble.procedencia ?? '') : '',
          mueble_nro_placa: esVehiculo ? (mueble.placa ?? '') : '',
        }
      : {};

    let camposMuebleEspecificos: Record<string, string> = {};

    if (mueble) {
      switch (mueble.tipo_bien) {
        case 'MOTONAVE':
          camposMuebleEspecificos = {
            mueble_tipo_casco: mueble.tipo_casco ?? '',
            mueble_eslora: mueble.eslora == null ? '' : String(mueble.eslora),
            mueble_material_construccion: mueble.material_construccion ?? '',
            mueble_potencia_motor:
              mueble.potencia_motor == null
                ? ''
                : String(mueble.potencia_motor),
            mueble_matricula_nautica: mueble.matricula ?? '',
          };
          break;
        case 'AERONAVE':
          camposMuebleEspecificos = {
            mueble_marca_aeronave: mueble.marca ?? '',
            mueble_modelo_aeronave: mueble.modelo ?? '',
            mueble_matricula_aeronave: mueble.matricula ?? '',
          };
          break;
        case 'VEHICULO':
          camposMuebleEspecificos = {
            mueble_tipo_vehiculo: mueble.tipo_vehiculo ?? '',
            mueble_marca_vehiculo: mueble.marca ?? '',
            mueble_modelo_vehiculo: mueble.modelo ?? '',
            mueble_cilindrada:
              mueble.cilindrada == null ? '' : String(mueble.cilindrada),
            mueble_procedencia: mueble.procedencia ?? '',
            mueble_nro_placa: mueble.placa ?? '',
          };
          break;
        case 'OTROS':
          camposMuebleEspecificos = {
            mueble_descripcion_otros: mueble.descripcion ?? '',
          };
          break;
      }
    }

    return {
      esPersonaNatural: Boolean(
        beneficiarioNatural ?? (!beneficiariosTramite.length && personaNatural),
      ),
      esPersonaJuridica: Boolean(
        beneficiarioJuridico ??
        (!beneficiariosTramite.length && personaJuridica),
      ),
      enajenantes,
      adquirientes,
      campos: {
        ...camposComunes,
        ...camposActores,
        ...camposInmueble,
        ...camposMuebleBase,
        ...camposMuebleEspecificos,
      },
    };
  }
}
