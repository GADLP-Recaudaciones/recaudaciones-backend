import { impedirEdicionIngresoPagado } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { ArancelTarifa } from 'src/modules/arancel/arancel-tarifa/entities/arancel-tarifa.entity';
import { DetalleLiquidacion } from '../detalle-liquidacion/entities/detalle-liquidacion.entity';
import { IngresoTramite } from '../ingreso-tramite/entities/ingreso-tramite.entity';
import { RequisitoEntregado } from '../requisito-entregado/entities/requisito-entregado.entity';
import { Liquidacion } from './entities/liquidacion.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { TramitePersona } from 'src/modules/tramite/tramite-persona/entities/tramite-persona.entity';
import { GenerarLiquidacionAtencionDto } from './dto/generar-liquidacion-atencion.dto';
import { ArancelCalculoService } from 'src/modules/arancel/arancel-calculo/arancel-calculo.service';
import { ArancelDetalleRelacion } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle-relacion.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import {
  DatosLiquidacionPdf,
  PersonaLiquidacionPdf,
} from './pdf/liquidacion-pdf.types';
import { LiquidacionPdfBuilder } from './pdf/liquidacion-pdf.builder';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import * as path from 'path';
import * as fs from 'fs';
import { CuentaBancaria } from 'src/modules/catalogo/cuenta-bancaria/entities/cuenta-bancaria.entity';

@Injectable()
export class AtencionLiquidacionService {
  constructor(
    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,
    @InjectRepository(IngresoTramite)
    private readonly ingresoRepository: Repository<IngresoTramite>,
    @InjectRepository(Liquidacion)
    private readonly liquidacionRepository: Repository<Liquidacion>,
    @InjectRepository(ArancelTarifa)
    private readonly tarifaRepository: Repository<ArancelTarifa>,
    @InjectRepository(RequisitoEntregado)
    private readonly requisitoRepository: Repository<RequisitoEntregado>,
    @InjectRepository(DetalleLiquidacion)
    private readonly detalleLiquidacionRepository: Repository<DetalleLiquidacion>,
    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,
    @InjectRepository(TramitePersona)
    private readonly tramitePersonaRepository: Repository<TramitePersona>,
    private readonly dataSource: DataSource,
    private readonly arancelCalculoService: ArancelCalculoService,
    @InjectRepository(ArancelDetalleRelacion)
    private readonly arancelDetalleRelacionRepository: Repository<ArancelDetalleRelacion>,

    private readonly liquidacionPdfBuilder: LiquidacionPdfBuilder,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,

    @InjectRepository(CuentaBancaria)
    private readonly cuentaBancariaRepository: Repository<CuentaBancaria>,
  ) {}
  private readonly rutaLogoSimple = path.join(
    process.cwd(),
    'src',
    'assets',
    'logo-simple.png',
  );

  private readonly rutaLogoMarcaAgua = path.join(
    process.cwd(),
    'src',
    'assets',
    'logo-gadlp.png',
  );

  private leerLogoComoDataUri(ruta: string): string {
    try {
      if (!fs.existsSync(ruta)) return '';
      const buffer = fs.readFileSync(ruta);
      return `data:image/png;base64,${buffer.toString('base64')}`;
    } catch {
      return '';
    }
  }
  async listarConceptosVigentes(ingresoId: string, grupo?: string) {
    const hoy = this.fechaLocal();

    // 1. Obtener el ingreso y su arancel detalle asociado
    const ingreso = await this.ingresoRepository.findOne({
      where: {
        id: ingresoId,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: {
        arancel_detalle: true,
      },
    });

    if (!ingreso) {
      throw new NotFoundException('No se encontró el ingreso del trámite.');
    }

    if (!ingreso.arancel_detalle) {
      throw new NotFoundException(
        'El ingreso no tiene un arancel detalle asociado.',
      );
    }

    const arancelDetalleId = ingreso.arancel_detalle.id;

    // 2. Buscar los hijos tipo VALORES con tarifa vigente
    const query = this.arancelDetalleRelacionRepository
      .createQueryBuilder('relacion')
      .innerJoinAndSelect('relacion.hijo', 'hijo')
      .innerJoinAndSelect(
        'hijo.tarifas',
        'tarifa',
        `tarifa.estado = 'ACTIVO'
       AND tarifa._deleted_at IS NULL
       AND tarifa.vigente_desde <= :hoy
       AND (
         tarifa.vigente_hasta IS NULL
         OR tarifa.vigente_hasta >= :hoy
       )`,
        { hoy },
      )
      .leftJoinAndSelect('hijo.arancel_general', 'general')
      .where('relacion.padre_id = :arancelDetalleId', {
        arancelDetalleId,
      })
      .andWhere("relacion.tipo_relacion = 'VALORES'")
      .andWhere("relacion.estado = 'ACTIVO'")
      .andWhere('relacion._deleted_at IS NULL')
      .andWhere("hijo.estado = 'ACTIVO'")
      .andWhere('hijo._deleted_at IS NULL');

    if (grupo) {
      query.andWhere('hijo.grupo = :grupo', {
        grupo: grupo.toUpperCase(),
      });
    }

    const relaciones = await query.orderBy('hijo.nro_arancel', 'ASC').getMany();

    // 3. Construir respuesta
    return {
      detalles: relaciones.map((relacion) => {
        const hijo = relacion.hijo;
        const tarifa = hijo.tarifas[0];

        return {
          arancel_detalle_id: hijo.id,
          nro_arancel: hijo.nro_arancel,
          descripcion: hijo.descripcion,
          arancel_general: hijo.arancel_general?.descripcion ?? '',
          monto: tarifa.monto,
          tarifa: {
            id: tarifa.id,
            vigente_desde: tarifa.vigente_desde,
            vigente_hasta: tarifa.vigente_hasta,
            monto: tarifa.monto,
            estado: tarifa.estado,
          },
        };
      }),
    };
  }

  async obtenerPorIngreso(ingresoId: string) {
    const liquidacion = await this.liquidacionRepository.findOne({
      where: {
        ingreso_tramite_id: ingresoId,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
    });
    if (!liquidacion) return null;
    const detalles = await this.detalleLiquidacionRepository.find({
      where: {
        liquidacion_id: liquidacion.id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { arancel_detalle: true },
      order: { created_at: 'ASC' },
    });
    return this.mapear(liquidacion, detalles);
  }

  async generarDocumentoImpresion(ingresoId: string) {
    const liquidacion = await this.obtenerPorIngreso(ingresoId);

    if (!liquidacion) {
      throw new NotFoundException(
        'El ingreso aún no tiene una liquidación generada.',
      );
    }

    const ingreso = await this.ingresoRepository.findOne({
      where: {
        id: ingresoId,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: {
        tramite: {
          personas: {
            persona_natural: true,
            persona_juridica: true,
          },
        },
      },
    });

    if (!ingreso) {
      throw new NotFoundException(
        'No se encontró el expediente asociado a la liquidación.',
      );
    }

    const representantes = await this.tramitePersonaRepository.find({
      where: {
        tramite_id: ingreso.tramite.id,
        titular: false,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: {
        persona_natural: true,
        persona_juridica: true,
      },
      order: {
        created_at: 'ASC',
      },
    });

    const titular =
      ingreso.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;

    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;

    const solicitante = personaNatural
      ? [
          personaNatural.nombres,
          personaNatural.apellido_paterno,
          personaNatural.apellido_materno,
        ]
          .filter(Boolean)
          .join(' ')
      : (personaJuridica?.razon_social ?? '—');

    const escapar = (valor: string | number | null | undefined) =>
      String(valor ?? '—')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const moneda = (valor: string | number) =>
      new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(valor) || 0);

    const fecha = (valor: string) => {
      const [anio, mes, dia] = valor.slice(0, 10).split('-');
      return `${dia}/${mes}/${anio}`;
    };

    const documentoPersona = (
      persona: NonNullable<(typeof representantes)[number]['persona_natural']>,
    ) =>
      `${persona.tipo_documento ?? ''} ${persona.numero_documento ?? ''}${
        persona.complemento ? `-${persona.complemento}` : ''
      }${persona.expedido ? ` ${persona.expedido}` : ''}`.trim();

    const representantesHtml = representantes.length
      ? `
      <section class="representantes">
        <div class="seccion-titulo">REPRESENTANTES LEGALES</div>

        <div class="representantes-grid">
          ${representantes
            .map((registro) => {
              const persona = registro.persona_natural;
              const juridica = registro.persona_juridica;

              const nombre = persona
                ? [
                    persona.nombres,
                    persona.apellido_paterno,
                    persona.apellido_materno,
                  ]
                    .filter(Boolean)
                    .join(' ')
                : (juridica?.razon_social ?? '—');

              const documento = persona
                ? documentoPersona(persona)
                : juridica?.nit
                  ? `NIT ${juridica.nit}`
                  : '';

              return `
                <div class="representante">
                  <strong>${escapar(nombre)}</strong>
                  ${documento ? `<small>${escapar(documento)}</small>` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `
      : '';

    const filas = liquidacion.detalles
      .map(
        (detalle) => `
        <tr>
          <td class="codigo">${escapar(detalle.nro_arancel)}</td>
          <td class="descripcion">${escapar(detalle.descripcion)}</td>
          <td class="numero">${escapar(detalle.cantidad)}</td>
          <td class="numero">
            ${escapar(moneda(detalle.precio_unitario))}
          </td>
          <td class="numero">
            ${escapar(moneda(detalle.sub_total ?? 0))}
          </td>
        </tr>
      `,
      )
      .join('');

    const numeroSeguro = escapar(liquidacion.nro_liquidacion);

    // Logos embebidos como data URI para que la impresión no dependa de rutas HTTP.
    const logoSimpleDataUri = this.leerLogoComoDataUri(this.rutaLogoSimple);
    const logoMarcaAguaDataUri = this.leerLogoComoDataUri(
      this.rutaLogoMarcaAgua,
    );

    // Contenido de cada copia.
    const comprobanteHtml = `
    <div class="comprobante">

      <header class="encabezado">
        ${
          logoSimpleDataUri
            ? `<img class="logo-simple" src="${logoSimpleDataUri}" alt="GADLP" />`
            : ''
        }
        <div class="institucion">
          GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ
        </div>

        <div class="dependencia">
          DIRECCIÓN ESPECIAL DE FINANZAS
        </div>

        <div class="dependencia">
          VENTANILLA ÚNICA DE TRÁMITES
        </div>

        <h1>LIQUIDACIÓN DE ARANCELES</h1>
        <div class="subtitulo">DOCUMENTO DE LIQUIDACIÓN</div>
      </header>

      <section class="informacion">

        <div class="dato">
          <span>N.º DE LIQUIDACIÓN</span>
          <strong>${numeroSeguro}</strong>
        </div>

        <div class="dato">
          <span>FECHA DE LIQUIDACIÓN</span>
          <strong>${escapar(fecha(liquidacion.fecha))}</strong>
        </div>

        <div class="dato">
          <span>N.º DE TRÁMITE</span>
          <strong>${escapar(ingreso.tramite.nro_tramite)}</strong>
        </div>

        <div class="dato">
          <span>SOLICITANTE</span>
          <strong>${escapar(solicitante)}</strong>
        </div>

      </section>

      ${representantesHtml}

      <table class="tabla">

        <thead>
          <tr>
            <th>CÓDIGO</th>
            <th>DESCRIPCIÓN</th>
            <th class="numero">CANT.</th>
            <th class="numero">P. UNITARIO</th>
            <th class="numero">SUBTOTAL</th>
          </tr>
        </thead>

        <tbody>
          ${filas}
        </tbody>

        <tfoot>
          <tr>
            <td colspan="4" class="total-label">
              TOTAL A PAGAR
            </td>
            <td class="total-valor numero">
              Bs ${escapar(moneda(liquidacion.monto_total))}
            </td>
          </tr>
        </tfoot>

      </table>

      <div class="nota">
        Este documento corresponde a una liquidación de aranceles
        y no constituye comprobante de pago.
      </div>

      <div class="pie">
        <div class="firma">
          <strong>RESPONSABLE DE LA ATENCIÓN</strong>
          <span>Firma y sello del servidor público</span>
        </div>

        <div class="codigo-documento">
          ${numeroSeguro}
        </div>
      </div>

    </div>
  `;

    // Las dos copias contienen exactamente la misma información.
    const html = `<!doctype html>
<html lang="es">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">

  <title>Liquidación ${numeroSeguro}</title>

  <style>

    * {
      box-sizing: border-box;
    }

    @page {
      size: Letter portrait;
      margin: 7mm;
    }

    html,
    body {
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      color: #243b4a;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    body {
      padding: 0;
    }

    .acciones {
      width: 100%;
      max-width: 210mm;
      margin: 10px auto;
      text-align: right;
    }

    .acciones button {
      padding: 10px 20px;
      border: none;
      border-radius: 5px;
      background: #16536d;
      color: white;
      font-weight: bold;
      cursor: pointer;
    }

    .hoja {
      width: 100%;
      height: 265.4mm;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .copia {
      height: 50%;
      min-height: 0;
      flex: 1 1 50%;
      padding: 3mm 4mm;
      overflow: hidden;
      position: relative;
    }

    .copia::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image: ${
        logoMarcaAguaDataUri ? `url("${logoMarcaAguaDataUri}")` : 'none'
      };
      background-repeat: no-repeat;
      background-position: center center;
      background-size: 60%;
      opacity: 0.14;
      pointer-events: none;
      z-index: 0;
    }

    .copia > .comprobante {
      position: relative;
      z-index: 1;
    }

    .copia:first-child {
      border-bottom: 1px dashed #8999a4;
    }

    .comprobante {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .encabezado {
      text-align: center;
      padding-bottom: 5px;
      margin-bottom: 8px;
      border-bottom: 2px solid #16536d;
      position: relative;
      min-height: 42px;
    }

    .logo-simple {
      position: absolute;
      top: -2px;
      left: 0;
      height: 60px;
      width: auto;
    }

    .institucion {
      font-size: 13px;
      font-weight: 800;
      letter-spacing: .025em;
      color: #153b52;
      margin-bottom: 3px;
    }

    .dependencia {
      font-size: 8px;
      color: #607888;
      letter-spacing: .08em;
      margin: 2px 0;
    }

    h1 {
      margin: 8px 0 2px;
      font-size: 16px;
      color: #16536d;
      letter-spacing: .06em;
    }

    .subtitulo {
      font-size: 7px;
      color: #718391;
      letter-spacing: .13em;
    }

    .informacion {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5px;
      margin-bottom: 7px;
    }

    .dato {
      border: 1px solid #d7e1e8;
      border-radius: 3px;
      padding: 5px 7px;
      min-height: 34px;
      background: #f8fafb;
      overflow-wrap: anywhere;
    }

    .dato span {
      display: block;
      font-size: 7px;
      font-weight: bold;
      color: #687f8d;
      margin-bottom: 3px;
      letter-spacing: .05em;
    }

    .dato strong {
      display: block;
      font-size: 9px;
      color: #193d53;
      overflow-wrap: anywhere;
    }

    .representantes {
      margin-bottom: 7px;
      padding: 5px 7px;
      border: 1px solid #d7e1e8;
      border-radius: 3px;
      background: #fafcfd;
    }

    .seccion-titulo {
      font-size: 7px;
      font-weight: bold;
      color: #526879;
      letter-spacing: .07em;
      margin-bottom: 4px;
    }

    .representantes-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
    }

    .representante {
      border: 1px solid #e1e8ed;
      background: white;
      padding: 4px 5px;
      border-radius: 2px;
      overflow-wrap: anywhere;
    }

    .representante strong {
      display: block;
      font-size: 8px;
      color: #193d53;
    }

    .representante small {
      display: block;
      font-size: 7px;
      color: #6b7e8b;
      margin-top: 2px;
    }

    .tabla {
      width: 100%;
      border-collapse: collapse;
      font-size: 8px;
      margin-bottom: 6px;
    }

    .tabla th {
      background: #eaf1f5;
      color: #25475a;
      font-size: 7px;
      padding: 5px 4px;
      border: 1px solid #ccd9e1;
      text-align: left;
    }

    .tabla td {
      padding: 5px 4px;
      border: 1px solid #d8e1e7;
      vertical-align: top;
      overflow-wrap: anywhere;
    }

    .tabla tbody tr:nth-child(even) {
      background: #f7f9fa;
    }

    .tabla .codigo {
      width: 16%;
    }

    .tabla .descripcion {
      width: 36%;
    }

    .numero {
      text-align: right !important;
      white-space: nowrap;
    }

    .tabla tfoot td {
      background: #edf3f6;
      font-weight: bold;
      border: 1px solid #ccd9e1;
    }

    .total-label {
      text-align: right;
      color: #25475a;
      font-size: 8px;
    }

    .total-valor {
      color: #087078;
      font-size: 10px;
    }

    .nota {
      padding: 5px 7px;
      background: #f1f6f8;
      border-left: 2px solid #4b899b;
      color: #536c7a;
      font-size: 7px;
      line-height: 1.4;
      margin-top: 2px;
    }

    .pie {
      margin-top: auto;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      padding-top: 8px;
    }

    .firma {
      width: 190px;
      text-align: center;
      border-top: 1px solid #788d99;
      padding-top: 4px;
      color: #607582;
    }

    .firma strong {
      display: block;
      font-size: 7px;
      color: #25475a;
      margin-bottom: 3px;
    }

    .firma span {
      font-size: 7px;
    }

    .codigo-documento {
      font-size: 7px;
      color: #718391;
      font-weight: bold;
    }

    @media screen {
      body {
        background: #e9eef2;
      }

      .hoja {
        max-width: 196mm;
        margin: 0 auto;
        background: white;
        box-shadow: 0 2px 15px rgba(0,0,0,.12);
      }
    }

    @media print {
      .acciones {
        display: none !important;
      }

      .hoja {
        width: 100%;
        height: 265.4mm;
        margin: 0;
        box-shadow: none;
      }

      .copia {
        break-inside: avoid;
        page-break-inside: avoid;
      }

      .copia:first-child {
        border-bottom: 1px dashed #8999a4;
      }

      thead {
        display: table-header-group;
      }

      tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
    }

  </style>
</head>

<body>

  <div class="acciones">
    <button type="button" onclick="window.print()">
      Imprimir / Guardar como PDF
    </button>
  </div>

  <main class="hoja">

    <section class="copia">
      ${comprobanteHtml}
    </section>

    <section class="copia">
      ${comprobanteHtml}
    </section>

  </main>

</body>
</html>`;

    return {
      numero: liquidacion.nro_liquidacion,
      html,
    };
  }

  async generar(
    ingresoId: string,
    dto: GenerarLiquidacionAtencionDto,
    userId: string,
  ) {
    await impedirEdicionIngresoPagado(this.ingresoRepository.manager, ingresoId);
    const ingreso = await this.ingresoRepository.findOne({
      where: { id: ingresoId, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: { arancel_detalle: true },
    });
    if (!ingreso) {
      throw new NotFoundException('No se encontró el ingreso VUT activo.');
    }

    const requisitos = await this.requisitoRepository.find({
      where: {
        ingreso_tramite_id: ingreso.id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
    });
    if (requisitos.length === 0) {
      throw new BadRequestException(
        'El servicio no tiene requisitos configurados. Configure al menos uno antes de generar la liquidación.',
      );
    }
    if (
      requisitos.some((requisito) => requisito.estado_revision !== 'VERIFICADO')
    ) {
      throw new BadRequestException(
        'Complete la verificación de todos los requisitos antes de generar la liquidación.',
      );
    }
    if (!dto.conceptos?.length) {
      throw new BadRequestException(
        'Agregue al menos un concepto a la liquidación.',
      );
    }
    const idsArancel = dto.conceptos.map(
      (concepto) => concepto.arancel_detalle_id,
    );
    if (new Set(idsArancel).size !== idsArancel.length) {
      throw new BadRequestException(
        'No repita el mismo arancel. Si necesita más unidades, aumente la cantidad de la fila.',
      );
    }

    const hoy = this.fechaLocal();
    const conceptosPreparados = await Promise.all(
      dto.conceptos.map(async (concepto) => {
        if (
          !Number.isInteger(concepto.cantidad) ||
          concepto.cantidad < 1 ||
          concepto.cantidad > 100000
        ) {
          throw new BadRequestException(
            'Cada cantidad debe ser un entero entre 1 y 100000.',
          );
        }
        const arancel = await this.arancelDetalleRepository.findOne({
          where: {
            id: concepto.arancel_detalle_id,
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
          },
        });
        if (!arancel) {
          throw new NotFoundException(
            'Uno de los aranceles seleccionados ya no está activo.',
          );
        }

        const {
          permite_calculo: permiteCalculo,
          campo_input: campoInput,
          valor_referencia: valorReferencia,
        } = await this.arancelCalculoService.tieneConfiguracion(arancel.id);

        let montoBase = concepto.monto_base ?? 0;
        let montoUnitario: number;

        if (permiteCalculo) {
          let input: Record<string, unknown> = {};

          if (campoInput) {
            if (!Number.isFinite(montoBase) || montoBase < 0) {
              throw new BadRequestException(
                `Ingrese el monto base para calcular ${arancel.nro_arancel}.`,
              );
            }
            input = { [campoInput]: montoBase };
          } else if (valorReferencia !== undefined) {
            montoBase = valorReferencia;
          }

          const calculo = await this.arancelCalculoService.calcularSwitch(
            arancel.id,
            input,
          );
          montoUnitario = calculo.monto_a_pagar;
        } else {
          if (montoBase !== 0) {
            throw new BadRequestException(
              `${arancel.nro_arancel} no tiene configuración de cálculo activa.`,
            );
          }
          const tarifas = await this.tarifaRepository
            .createQueryBuilder('tarifa')
            .where('tarifa.arancel_detalle_id = :detalleId', {
              detalleId: arancel.id,
            })
            .andWhere('tarifa.estado = :estado', { estado: 'ACTIVO' })
            .andWhere('tarifa._deleted_at IS NULL')
            .andWhere('tarifa.vigente_desde <= :hoy', { hoy })
            .andWhere(
              '(tarifa.vigente_hasta IS NULL OR tarifa.vigente_hasta >= :hoy)',
              { hoy },
            )
            .getMany();
          if (!tarifas.length) {
            throw new BadRequestException(
              `No existe tarifa vigente para ${arancel.nro_arancel}.`,
            );
          }
          if (tarifas.length > 1) {
            throw new ConflictException(
              `Hay más de una tarifa vigente para ${arancel.nro_arancel}.`,
            );
          }
          montoUnitario = Number(tarifas[0].monto);
        }

        const precioCentavos = Math.round(montoUnitario * 100);
        const subtotalCentavos = precioCentavos * concepto.cantidad;
        if (
          !Number.isSafeInteger(precioCentavos) ||
          precioCentavos < 0 ||
          !Number.isSafeInteger(subtotalCentavos)
        ) {
          throw new BadRequestException(
            `El importe de ${arancel.nro_arancel} está fuera del rango permitido.`,
          );
        }

        return {
          arancel,
          cantidad: concepto.cantidad,
          montoBase,
          precioCentavos,
          subtotalCentavos,
          codigoCertificado: concepto.codigo_certificado?.trim() || null,
        };
      }),
    );

    const totalCentavos = conceptosPreparados.reduce(
      (total, concepto) => total + concepto.subtotalCentavos,
      0,
    );
    if (!Number.isSafeInteger(totalCentavos)) {
      throw new BadRequestException(
        'El total de la liquidación está fuera del rango permitido.',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `liquidacion-vut:${ingreso.id}`,
      ]);
      const liquidacionRepo = manager.getRepository(Liquidacion);
      const yaGenerada = await liquidacionRepo.findOne({
        where: {
          ingreso_tramite_id: ingreso.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
      });
      if (yaGenerada) {
        const pagosRegistrados: { id: string }[] = await manager.query(
          `SELECT id
         FROM pago.pago
         WHERE tramite_id = $1
           AND estado = 'ACTIVO'
           AND _deleted_at IS NULL
         LIMIT 1`,
          [ingreso.tramite_id],
        );
        if (
          yaGenerada.estado_liquidacion !== 'PENDIENTE' ||
          pagosRegistrados.length > 0
        ) {
          throw new ConflictException(
            'La liquidación ya tiene un pago o dejó de estar pendiente y no se puede modificar.',
          );
        }

        const detalleRepo = manager.getRepository(DetalleLiquidacion);
        const existentes = await detalleRepo.find({
          where: {
            liquidacion_id: yaGenerada.id,
          },
        });
        const ahora = new Date();
        const arancelesSolicitados = new Set(
          conceptosPreparados.map((concepto) => concepto.arancel.id),
        );
        const detallesActualizados = conceptosPreparados.map((concepto) => {
          const detalle =
            existentes.find(
              (item) => item.arancel_detalle_id === concepto.arancel.id,
            ) ??
            detalleRepo.create({
              liquidacion_id: yaGenerada.id,
              arancel_detalle_id: concepto.arancel.id,
              created_at: ahora,
              user_created: userId,
            });
          detalle.arancel_detalle = concepto.arancel;
          detalle.cantidad = concepto.cantidad;
          detalle.monto_base = (
            Math.round(concepto.montoBase * 100) / 100
          ).toFixed(2);
          detalle.precio_unitario = (concepto.precioCentavos / 100).toFixed(2);
          detalle.sub_total = (concepto.subtotalCentavos / 100).toFixed(2);
          detalle.codigo_certificado = concepto.codigoCertificado;
          detalle.estado = 'ACTIVO';
          detalle.deleted_at = null;
          detalle.user_delete = userId;
          detalle.updated_at = ahora;
          detalle.user_update = userId;
          return detalle;
        });
        const retirados = existentes.filter(
          (detalle) =>
            !arancelesSolicitados.has(detalle.arancel_detalle_id) &&
            detalle.estado === 'ACTIVO',
        );
        for (const detalle of retirados) {
          detalle.estado = 'INACTIVO';
          detalle.deleted_at = ahora;
          detalle.user_delete = userId;
        }
        await detalleRepo.save([...detallesActualizados, ...retirados]);
        yaGenerada.monto_total = (totalCentavos / 100).toFixed(2);
        yaGenerada.updated_at = ahora;
        yaGenerada.user_update = userId;
        await liquidacionRepo.save(yaGenerada);
        const lineas = await detalleRepo.find({
          where: {
            liquidacion_id: yaGenerada.id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
          relations: { arancel_detalle: true },
          order: { created_at: 'ASC' },
        });
        const tramiteRepo = manager.getRepository(Tramite);
        const tramite = await tramiteRepo.findOneByOrFail({
          id: ingreso.tramite_id,
        });
        tramite.estado_tramite = 'PAGO';
        tramite.user_update = userId;
        tramite.updated_at = ahora;
        await tramiteRepo.save(tramite);
        return this.mapear(yaGenerada, lineas);
      }

      const anio = Number(hoy.slice(0, 4));
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `liquidacion-vut-correlativo:${anio}`,
      ]);
      const ultima = await liquidacionRepo
        .createQueryBuilder('liquidacion')
        .where('liquidacion.nro_liquidacion LIKE :prefijo', {
          prefijo: `${anio}-%`,
        })
        .orderBy('liquidacion.nro_liquidacion', 'DESC')
        .getOne();
      const ultimoCorrelativo = Number(
        ultima?.nro_liquidacion.split('-')[1] ?? 0,
      );
      const ahora = new Date();
      const liquidacion = await liquidacionRepo.save(
        liquidacionRepo.create({
          ingreso_tramite_id: ingreso.id,
          nro_liquidacion: `${anio}-${String(ultimoCorrelativo + 1).padStart(6, '0')}`,
          fecha: hoy,
          monto_total: (totalCentavos / 100).toFixed(2),
          observacion: ingreso.observacion,
          estado_liquidacion: 'PENDIENTE',
          estado: 'ACTIVO',
          created_at: ahora,
          updated_at: null,
          deleted_at: null,
          user_created: userId,
          user_update: null,
          user_delete: null,
        }),
      );

      const detalleRepo = manager.getRepository(DetalleLiquidacion);
      const detalles = await detalleRepo.save(
        conceptosPreparados.map((concepto) =>
          detalleRepo.create({
            liquidacion_id: liquidacion.id,
            arancel_detalle_id: concepto.arancel.id,
            arancel_detalle: concepto.arancel,
            cantidad: concepto.cantidad,
            monto_base: (Math.round(concepto.montoBase * 100) / 100).toFixed(2),
            precio_unitario: (concepto.precioCentavos / 100).toFixed(2),
            sub_total: (concepto.subtotalCentavos / 100).toFixed(2),
            codigo_certificado: concepto.codigoCertificado,
            codigo_resolucion: null,
            rango_vendidos: null,
            observacion: null,
            estado: 'ACTIVO',
            created_at: ahora,
            updated_at: ahora,
            deleted_at: null,
            user_created: userId,
            user_update: null,
            user_delete: userId,
          }),
        ),
      );
      const tramiteRepo = manager.getRepository(Tramite);
      const tramite = await tramiteRepo.findOneByOrFail({
        id: ingreso.tramite_id,
      });
      tramite.estado_tramite = 'PAGO';
      tramite.user_update = userId;
      tramite.updated_at = ahora;
      await tramiteRepo.save(tramite);
      return this.mapear(liquidacion, detalles);
    });
  }

  private fechaLocal(): string {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const parte = (tipo: string) =>
      partes.find((item) => item.type === tipo)?.value ?? '';
    return `${parte('year')}-${parte('month')}-${parte('day')}`;
  }

  private mapear(liquidacion: Liquidacion, detalles: DetalleLiquidacion[]) {
    return {
      id: liquidacion.id,
      ingreso_tramite_id: liquidacion.ingreso_tramite_id,
      nro_liquidacion: liquidacion.nro_liquidacion,
      fecha: liquidacion.fecha,
      monto_total: liquidacion.monto_total,
      observacion: liquidacion.observacion,
      estado_liquidacion: liquidacion.estado_liquidacion,
      estado: liquidacion.estado,
      detalles: detalles.map((detalle) => ({
        id: detalle.id,
        arancel_detalle_id: detalle.arancel_detalle_id,
        nro_arancel: detalle.arancel_detalle?.nro_arancel ?? '',
        descripcion: detalle.arancel_detalle?.descripcion ?? '',
        cantidad: detalle.cantidad,
        monto_base: detalle.monto_base,
        precio_unitario: detalle.precio_unitario,
        sub_total: detalle.sub_total,
        codigo_certificado: detalle.codigo_certificado ?? null,
      })),
    };
  }

  async obtenerDatosPdfLiquidacion(
    ingresoId: string,
    userId: string,
  ): Promise<DatosLiquidacionPdf> {
    const liquidacion = await this.obtenerPorIngreso(ingresoId);
    if (!liquidacion) {
      throw new NotFoundException(
        'El ingreso aún no tiene una liquidación generada.',
      );
    }

    const ingreso = await this.ingresoRepository.findOne({
      where: { id: ingresoId, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: {
        tramite: true,
        arancel_detalle: {
          arancel_general: {
            unidad_ejecutora: true,
          },
        },
      },
    });
    if (!ingreso) {
      throw new NotFoundException(
        'No se encontró el expediente asociado a la liquidación.',
      );
    }

    const usuario = await this.usuarioRepository.findOne({
      where: { id: userId, estado: 'ACTIVO', deletedAt: IsNull() },
    });

    const unidadOrganizacionalId =
      ingreso.arancel_detalle?.arancel_general?.unidad_ejecutora
        ?.unidad_organizacional_id ?? null;

    const cuentaBancaria = unidadOrganizacionalId
      ? await this.cuentaBancariaRepository.findOne({
          where: {
            unidad_organizacional_id: unidadOrganizacionalId,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
          order: { createdAt: 'ASC' },
        })
      : null;

    const numeroCuenta = cuentaBancaria?.nro_cuenta ?? '—';
    const nombreCuenta = cuentaBancaria?.nombre_cuenta ?? '—';

    const responsable = usuario
      ? [usuario.nombres, usuario.apellidoPaterno, usuario.apellidoMaterno]
          .filter(Boolean)
          .join(' ')
      : '—';
    // Todas las personas del trámite, activas.
    // Se separan en titulares (titular=true) y representantes (titular=false).
    const personas = await this.tramitePersonaRepository.find({
      where: {
        tramite_id: ingreso.tramite.id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: {
        persona_natural: true,
        persona_juridica: true,
      },
      order: { created_at: 'ASC' },
    });

    const nombrePersona = (
      persona: PersonaNatural | null,
      juridica: PersonaJuridica | null,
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
        : (juridica?.razon_social ?? '—');

    const documentoPersona = (
      persona: PersonaNatural | null,
      juridica: PersonaJuridica | null,
    ): string =>
      persona
        ? `${persona.tipo_documento ?? 'CI'} ${persona.numero_documento ?? ''}${
            persona.complemento ? `-${persona.complemento}` : ''
          }${persona.expedido ? ` ${persona.expedido}` : ''}`.trim()
        : juridica?.nit
          ? `NIT ${juridica.nit}`
          : '';

    const mapearPersona = (
      registro: TramitePersona,
    ): PersonaLiquidacionPdf => ({
      nombre: nombrePersona(
        registro.persona_natural,
        registro.persona_juridica,
      ),
      documento: documentoPersona(
        registro.persona_natural,
        registro.persona_juridica,
      ),
    });

    const moneda = (valor: string | number) =>
      new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(valor) || 0);

    const titulares = personas.filter((p) => p.titular).map(mapearPersona);
    const representantes = personas
      .filter((p) => !p.titular)
      .map(mapearPersona);

    return {
      numero: liquidacion.nro_liquidacion,
      fecha: liquidacion.fecha,
      nroTramite: ingreso.tramite.nro_tramite,
      numeroCuenta,
      nombreCuenta,
      titulares,
      representantes,
      detalles: liquidacion.detalles.map((detalle) => ({
        nro_arancel: detalle.nro_arancel,
        descripcion: detalle.descripcion,
        cantidad: detalle.cantidad,
        precio_unitario: moneda(detalle.precio_unitario),
        sub_total: moneda(detalle.sub_total ?? 0),
      })),
      montoTotal: moneda(liquidacion.monto_total),
      responsable,
    };
  }

  async generarPdfLiquidacion(
    ingresoId: string,
    userId: string,
  ): Promise<{ numero: string; buffer: Buffer }> {
    const datos = await this.obtenerDatosPdfLiquidacion(ingresoId, userId);
    const buffer = await this.liquidacionPdfBuilder.construir(datos);
    return { numero: datos.numero, buffer };
  }
}
