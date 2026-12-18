import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  FindOptionsWhere,
  IsNull,
  LessThanOrEqual,
  Repository,
} from 'typeorm';

import { CalculoTributario } from './entities/calculo-tributario.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { Alicuota } from '../alicuota/entities/alicuota.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CreateCalculoTributarioDto } from './dto/create-calculo-tributario.dto';
import { UpdateCalculoTributarioDto } from './dto/update-calculo-tributario.dto';
import { QueryCalculoTributarioDto } from './dto/query-calculo-tributario.dto';
import {
  CalculoTributarioPreviewResponse,
  CalculoTributarioCreateResponse,
  CalculoTributarioMessageResponse,
  CalculoTributarioResponse,
  SimulacionCalculoTributarioResponse,
} from './interface/calculo-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { mapearRespuesta } from './util/map-response-calculo-tributario.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Ufv } from 'src/modules/catalogo/ufv/entities/ufv.entity';
import { Calendario } from 'src/modules/catalogo/calendario/entities/calendario.entity';
import { CalcularCalculoTributarioDto } from './dto/calcular-calculo-tributario.dto';
import { SimularCalculoTributarioDto } from './dto/simular-calculo-tributario.dto';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { SujetoTransmision } from '../sujeto-transmision/entities/sujeto-transmision.entity';
import { ProformaTributariaPdfBuilder } from './pdf/proforma-tributaria-pdf.builder';
import { DatosProformaPdf } from './pdf/proforma-tributaria-pdf.types';
import { Formulario01PdfService } from './pdf/formulario-01-pdf.service';
import { Formulario02PdfService } from './pdf/formulario-02-pdf.service';
import { generarQrBuffer } from './util/qr.util';
import { readFileSync } from 'fs';
import { join } from 'path';

const MAX_DIAS_ANTIGUEDAD_UFV = 7;

function fechaLaPaz(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/La_Paz',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo: string) =>
    partes.find((parte) => parte.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

function sumarDias(fecha: string, dias: number): string {
  const resultado = new Date(`${fecha}T00:00:00.000Z`);
  resultado.setUTCDate(resultado.getUTCDate() + dias);
  return resultado.toISOString().slice(0, 10);
}

function diferenciaDias(inicio: string, fin: string): number {
  return Math.max(
    0,
    Math.floor(
      (Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) /
        86_400_000,
    ),
  );
}

function monto2(valor: number): string {
  return (Math.round((valor + Number.EPSILON) * 100) / 100).toFixed(2);
}

function enteroExcel(valor: number): number {
  return Math.floor(valor + 0.5);
}

function sumarAnios(fecha: string, anios: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  // Replica DATE(año + n, mes, día) de Excel, incluido el desbordamiento de 29-feb.
  return new Date(Date.UTC(anio + anios, mes - 1, dia))
    .toISOString()
    .slice(0, 10);
}

function interesCompuesto(
  base: number,
  tasaAnual: number,
  dias: number,
): number {
  if (dias <= 0) return 0;
  const factor =
    Math.round(((1 + tasaAnual / 360) ** dias - 1) * 100_000) / 100_000;
  return base * factor;
}

function numeroEnLetrasMenorMil(numero: number): string {
  const unidades = [
    '',
    'uno',
    'dos',
    'tres',
    'cuatro',
    'cinco',
    'seis',
    'siete',
    'ocho',
    'nueve',
  ];
  const especiales = [
    'diez',
    'once',
    'doce',
    'trece',
    'catorce',
    'quince',
    'dieciséis',
    'diecisiete',
    'dieciocho',
    'diecinueve',
    'veinte',
  ];
  const decenas = [
    '',
    '',
    'veinte',
    'treinta',
    'cuarenta',
    'cincuenta',
    'sesenta',
    'setenta',
    'ochenta',
    'noventa',
  ];
  const centenas = [
    '',
    'ciento',
    'doscientos',
    'trescientos',
    'cuatrocientos',
    'quinientos',
    'seiscientos',
    'setecientos',
    'ochocientos',
    'novecientos',
  ];
  if (numero === 0) return 'cero';
  if (numero === 100) return 'cien';
  if (numero <= 9) return unidades[numero];
  if (numero <= 20) return especiales[numero - 10];
  if (numero < 30) return `veinti${unidades[numero - 20]}`;
  if (numero < 100)
    return `${decenas[Math.floor(numero / 10)]}${numero % 10 ? ` y ${unidades[numero % 10]}` : ''}`;
  return `${centenas[Math.floor(numero / 100)]}${numero % 100 ? ` ${numeroEnLetrasMenorMil(numero % 100)}` : ''}`;
}

function numeroEnLetras(numero: number): string {
  const entero = Math.floor(Math.abs(numero));
  if (entero < 1000) return numeroEnLetrasMenorMil(entero);
  if (entero < 1_000_000) {
    const miles = Math.floor(entero / 1000);
    return `${miles === 1 ? 'mil' : `${numeroEnLetrasMenorMil(miles)} mil`}${entero % 1000 ? ` ${numeroEnLetrasMenorMil(entero % 1000)}` : ''}`;
  }
  const millones = Math.floor(entero / 1_000_000);
  return `${millones === 1 ? 'un millón' : `${numeroEnLetras(millones)} millones`}${entero % 1_000_000 ? ` ${numeroEnLetras(entero % 1_000_000)}` : ''}`;
}

function fechaFormatoBoliviano(
  valor: string | Date | null | undefined,
): string {
  if (!valor) return '—';
  const fecha =
    typeof valor === 'string'
      ? valor.slice(0, 10)
      : valor.toISOString().slice(0, 10);
  const [anio, mes, dia] = fecha.split('-');
  return anio && mes && dia ? `${dia}-${mes}-${anio}` : '—';
}

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: calculo-tributario.service.ts
 * Descripción:
 * Lógica de negocio para gestionar cálculos tributarios versionados.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class CalculoTributarioService {
  private readonly logger = new Logger(CalculoTributarioService.name);
  /** Logo institucional embebido como data URI (cacheado en memoria). */
  private logoDataUriCache: string | null = null;

  /** Escudo institucional para marca de agua (cacheado en memoria). */
  private escudoDataUriCache: string | null = null;

  /**
   * Devuelve logo-simple.png como data URI para incrustarlo en el SVG
   * de los formularios 01 y 02. Se cachea para no leer el archivo en cada
   * impresión.
   */
  private getLogoDataUri(): string {
    if (this.logoDataUriCache) return this.logoDataUriCache;
    const ruta = join(process.cwd(), 'src', 'assets', 'logo-simple.png');
    const base64 = readFileSync(ruta).toString('base64');
    this.logoDataUriCache = `data:image/png;base64,${base64}`;
    return this.logoDataUriCache;
  }

  private getEscudoDataUri(): string {
    if (this.escudoDataUriCache) return this.escudoDataUriCache;
    const ruta = join(process.cwd(), 'src', 'assets', 'logo-gadlp.png');
    const base64 = readFileSync(ruta).toString('base64');
    this.escudoDataUriCache = `data:image/png;base64,${base64}`;
    return this.escudoDataUriCache;
  }

  constructor(
    @InjectRepository(CalculoTributario)
    private readonly calculoRepository: Repository<CalculoTributario>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(Alicuota)
    private readonly alicuotaRepository: Repository<Alicuota>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
    @InjectRepository(Ufv)
    private readonly ufvRepository: Repository<Ufv>,
    @InjectRepository(Calendario)
    private readonly calendarioRepository: Repository<Calendario>,
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,
    @InjectRepository(SujetoTransmision)
    private readonly sujetoRepository: Repository<SujetoTransmision>,
    // en el constructor de CalculoTributarioService:
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,

    private readonly proformaPdfBuilder: ProformaTributariaPdfBuilder,

    private readonly formulario01PdfService: Formulario01PdfService,

    private readonly formulario02PdfService: Formulario02PdfService,
  ) {}

  /** Calcula la liquidación con la misma fórmula de la calculadora tributaria. */
  async previsualizar(
    dto: CalcularCalculoTributarioDto,
  ): Promise<CalculoTributarioPreviewResponse> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: dto.transmision_id, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        subtipo_tramite: true,
        tramite: { personas: { persona_juridica: true } },
      },
    });
    if (!transmision)
      throw new NotFoundException('No se encontró la transmisión activa.');
    if (!transmision.fecha_hecho_generador) {
      throw new BadRequestException(
        'Registre primero la fecha del hecho generador.',
      );
    }

    const fechaHecho = transmision.fecha_hecho_generador;
    const titular = transmision.tramite.personas?.find(
      (persona) =>
        persona.titular && persona.estado === 'ACTIVO' && !persona.deleted_at,
    );
    const tipoContribuyente = titular?.persona_juridica_id
      ? 'JURIDICA'
      : 'NATURAL';
    if (dto.es_exencion && tipoContribuyente !== 'JURIDICA') {
      throw new BadRequestException(
        'La exención solo está disponible para trámites de personas jurídicas.',
      );
    }
    const baseDeclarada = Number(transmision.base_imponible_dec ?? 0);
    const baseDocumental = Number(transmision.base_imponible_doc ?? 0);
    if (
      !Number.isFinite(Math.max(baseDeclarada, baseDocumental)) ||
      Math.max(baseDeclarada, baseDocumental) <= 0
    ) {
      throw new BadRequestException(
        'Registre una base declarada o documental mayor que cero.',
      );
    }
    const fechaLiquidacion = transmision.fecha_liquidacion ?? fechaLaPaz();
    const fechaLimite = await this.calcularFechaLimite(
      fechaHecho,
      dto.tipo_transmision,
    );
    const simulacion = await this.simular({
      tipo_tramite_id: transmision.subtipo_tramite.tipo_tramite_id,
      alicuota_id: dto.alicuota_id,
      fecha_hecho_generador: fechaHecho,
      fecha_liquidacion: fechaLiquidacion,
      // Convierte el plazo legal (incluye feriados para actos entre vivos)
      // en días calendario para reutilizar exactamente el cálculo de la calculadora.
      plazo_dias: diferenciaDias(fechaHecho, fechaLimite),
      base_imponible_declarada: baseDeclarada,
      base_imponible_documental: baseDocumental,
      tipo_transmision: dto.tipo_transmision,
      tipo_contribuyente: tipoContribuyente,
    });
    const parametros = {
      ...simulacion.parametros_aplicados,
      base_declarada: monto2(baseDeclarada),
      base_documental: monto2(baseDocumental),
      contribuyente: tipoContribuyente,
      es_exencion: dto.es_exencion === true,
    };
    const tasaInteresAplicada =
      Number(simulacion.intereses_10) > 0
        ? 10
        : Number(simulacion.intereses_6) > 0
          ? 6
          : Number(simulacion.intereses_4) > 0
            ? 4
            : 0;

    // La vista previa no modifica la base de datos ni versiona el cálculo.
    // La persistencia posterior reutiliza estos importes para que el pago y
    // la calculadora apliquen la misma base, UFV, intereses y multa.
    return {
      transmision_id: dto.transmision_id,
      alicuota_id: dto.alicuota_id,
      subtipo_tramite_id: transmision.subtipo_tramite_id,
      version_formula: simulacion.version_formula,
      parametros_aplicados: parametros,
      base_imponible: simulacion.base_imponible,
      alicuota_aplicada: simulacion.alicuota_aplicada,
      tributo_omitido: simulacion.tributo_omitido,
      interes_aplicado: tasaInteresAplicada.toFixed(4),
      intereses: simulacion.intereses,
      multa: simulacion.multa,
      exencion: dto.es_exencion ? '100.00' : simulacion.exencion,
      pago_a_cuenta: simulacion.pago_a_cuenta,
      deuda_tributaria: simulacion.deuda_tributaria,
      total_pagar: dto.es_exencion ? '0.00' : simulacion.total_pagar,
      estado_transmision: dto.es_exencion ? 'EXENCION' : 'NORMAL',
      dias_mora: simulacion.dias_mora,
      fecha_limite_pago: simulacion.fecha_limite_pago,
      // vigente señala la versión activa del cálculo; la fecha vencida ya
      // queda incorporada en intereses y multa, por tanto permite pagar.
      vigente: true,
      estado: 'ACTIVO',
      puede_pagar: true,
      recargos_pendientes: false,
    };
  }

  async calcular(
    dto: CalcularCalculoTributarioDto,
    idUsuario: string,
  ): Promise<CalculoTributarioResponse> {
    const vistaPrevia = await this.previsualizar(dto);
    const {
      puede_pagar: _puedePagar,
      recargos_pendientes: _recargosPendientes,
      ...datosPersistibles
    } = vistaPrevia;

    // Persiste el mismo cálculo completo usado en la vista previa y en la
    // calculadora, incluidos actualización UFV, intereses y multa por mora.
    await this.desactivarCalculosVigentes(dto.transmision_id);
    const entidad = this.calculoRepository.create({
      ...datosPersistibles,
      usuario_id: idUsuario,
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });
    const guardada = await this.calculoRepository.save(entidad);
    await this.transmisionRepository.update(dto.transmision_id, {
      estado_transmision: dto.es_exencion ? 'EXENCION' : 'NORMAL',
      _user_update: idUsuario,
      updatedAt: new Date(),
    });
    return mapearRespuesta(guardada);
  }

  async simular(
    dto: SimularCalculoTributarioDto,
  ): Promise<SimulacionCalculoTributarioResponse> {
    // Simulación deliberadamente de solo lectura: consulta alícuota, UFV y calendario.
    // No crea ni actualiza transmisiones, cálculos, liquidaciones o pagos.
    const alicuota = await this.alicuotaRepository.findOne({
      where: { id: dto.alicuota_id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!alicuota || alicuota.tipo_tramite_id !== dto.tipo_tramite_id) {
      throw new BadRequestException(
        'Seleccione una alícuota activa para el tipo de trámite elegido.',
      );
    }

    const baseDeclarada = Number(dto.base_imponible_declarada ?? 0);
    const baseDocumental = Number(dto.base_imponible_documental ?? 0);
    const baseReferencia = Math.max(baseDeclarada, baseDocumental);
    if (!Number.isFinite(baseReferencia) || baseReferencia <= 0) {
      throw new BadRequestException(
        'Ingrese una base declarada o documental mayor que cero.',
      );
    }

    const fechaHecho = dto.fecha_hecho_generador;
    if (!Number.isInteger(dto.plazo_dias) || dto.plazo_dias < 0) {
      throw new BadRequestException(
        'El plazo debe ser un número entero de días mayor o igual a cero.',
      );
    }
    const fechaLimite = sumarDias(fechaHecho, dto.plazo_dias);
    const vencido = dto.fecha_liquidacion > fechaLimite;
    const [ufvVencimiento, ufvLiquidacion] = await Promise.all([
      vencido
        ? this.ufvRepository.findOne({
            where: {
              fecha: LessThanOrEqual(fechaLimite),
              estado: 'ACTIVO',
              deletedAt: IsNull(),
            },
            order: { fecha: 'DESC' },
          })
        : Promise.resolve(null),
      this.ufvRepository.findOne({
        where: {
          fecha: LessThanOrEqual(dto.fecha_liquidacion),
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
        order: { fecha: 'DESC' },
      }),
    ]);
    const faltantes: string[] = [];
    if (vencido && (!ufvVencimiento || Number(ufvVencimiento.valor) <= 0))
      faltantes.push(
        `fecha de vencimiento (${fechaLimite} o una fecha previa)`,
      );
    if (vencido && (!ufvLiquidacion || Number(ufvLiquidacion.valor) <= 0))
      faltantes.push(
        `fecha estimada de liquidación (${dto.fecha_liquidacion} o una fecha previa)`,
      );
    if (faltantes.length)
      throw new BadRequestException(
        `Faltan valores UFV históricos para calcular: ${faltantes.join(' y ')}. Registre o sincronice esos valores en el catálogo UFV.`,
      );
    if (vencido && (!ufvVencimiento || !ufvLiquidacion))
      throw new BadRequestException(
        'No se pudieron recuperar los valores UFV requeridos.',
      );

    const ufvPagoAtrasada = Boolean(
      vencido &&
      ufvLiquidacion &&
      diferenciaDias(ufvLiquidacion.fecha, dto.fecha_liquidacion) >
        MAX_DIAS_ANTIGUEDAD_UFV,
    );
    const ufvVencimientoAtrasada = Boolean(
      vencido &&
      ufvVencimiento &&
      diferenciaDias(ufvVencimiento.fecha, fechaLimite) >
        MAX_DIAS_ANTIGUEDAD_UFV,
    );
    if (ufvPagoAtrasada || ufvVencimientoAtrasada) {
      const detalles = [
        ufvPagoAtrasada
          ? `pago ${dto.fecha_liquidacion}: último valor ${ufvLiquidacion?.valor} del ${ufvLiquidacion?.fecha}`
          : null,
        ufvVencimientoAtrasada
          ? `vencimiento ${fechaLimite}: último valor ${ufvVencimiento?.valor} del ${ufvVencimiento?.fecha}`
          : null,
      ].filter((detalle): detalle is string => Boolean(detalle));
      throw new BadRequestException(
        `No hay UFV suficientemente actualizada para ${detalles.join(' y ')}. Registre o sincronice los valores UFV faltantes antes de calcular.`,
      );
    }

    const porcentaje = Number(alicuota.porcentaje);
    if (!Number.isFinite(porcentaje) || porcentaje <= 0)
      throw new BadRequestException(
        'La alícuota debe tener un porcentaje mayor que cero.',
      );
    const ufvVencimientoValor = Number(ufvVencimiento?.valor ?? 1);
    const ufvLiquidacionValor = Number(ufvLiquidacion?.valor ?? 0);
    // La base imponible de referencia es un dato de entrada. La guía define
    // la actualización del tributo omitido directamente por el factor UFV.
    const baseActualizada = baseReferencia;
    // El tributo omitido se determina aplicando la alícuota porcentual a la base.
    const tributoOmitido = (baseReferencia * porcentaje) / 100;
    // Antes del vencimiento no hay mantenimiento ni actualización por UFV.
    const factorActualizacionUfv = vencido
      ? ufvLiquidacionValor / ufvVencimientoValor
      : 1;
    const tributoActualizado = tributoOmitido * factorActualizacionUfv;
    const mantenimientoValor = tributoActualizado - tributoOmitido;
    const corteCuatroAnios = sumarAnios(fechaLimite, 4);
    const corteSieteAnios = sumarAnios(fechaLimite, 7);
    const diasTramo4 = vencido
      ? diferenciaDias(
          fechaLimite,
          dto.fecha_liquidacion < corteCuatroAnios
            ? dto.fecha_liquidacion
            : corteCuatroAnios,
        )
      : 0;
    const diasTramo6 =
      vencido && dto.fecha_liquidacion > corteCuatroAnios
        ? diferenciaDias(
            corteCuatroAnios,
            dto.fecha_liquidacion < corteSieteAnios
              ? dto.fecha_liquidacion
              : corteSieteAnios,
          )
        : 0;
    const diasTramo10 =
      vencido && dto.fecha_liquidacion > corteSieteAnios
        ? diferenciaDias(corteSieteAnios, dto.fecha_liquidacion)
        : 0;
    const interes4 = interesCompuesto(tributoActualizado, 0.04, diasTramo4);
    const interes6 = interesCompuesto(tributoActualizado, 0.06, diasTramo6);
    const interes10 = interesCompuesto(tributoActualizado, 0.1, diasTramo10);
    const intereses = enteroExcel(interes4 + interes6 + interes10);
    const multaUfv = vencido
      ? dto.tipo_contribuyente === 'JURIDICA'
        ? 400
        : 150
      : 0;
    const multa = multaUfv * ufvLiquidacionValor;
    const deudaTributaria = enteroExcel(tributoActualizado + intereses);
    const totalBruto = deudaTributaria + multa;
    const totalPagar = Math.max(0, enteroExcel(totalBruto));

    return {
      tipo_tramite_id: dto.tipo_tramite_id,
      alicuota_id: alicuota.id,
      version_formula: 'UFV_LEY_812_INTERESES_ESCALONADOS_V5',
      parametros_aplicados: {
        simulacion: true,
        fecha_hecho_generador: fechaHecho,
        fecha_liquidacion: dto.fecha_liquidacion,
        tipo_transmision: dto.tipo_transmision,
        tipo_contribuyente: dto.tipo_contribuyente,
        plazo_dias: dto.plazo_dias,
        fecha_vencimiento: fechaLimite,
        fecha_corte_4: corteCuatroAnios,
        fecha_corte_7: corteSieteAnios,
        fecha_corte_10: dto.fecha_liquidacion,
        ufv_fecha_vencimiento: ufvVencimiento?.fecha ?? null,
        ufv_valor_vencimiento: String(ufvVencimiento?.valor ?? 0),
        ufv_fecha_liquidacion: ufvLiquidacion?.fecha ?? null,
        ufv_valor_liquidacion: String(ufvLiquidacion?.valor ?? 0),
        factor_actualizacion_ufv: factorActualizacionUfv,
        base_declarada: monto2(baseDeclarada),
        base_documental: monto2(baseDocumental),
        base_referencia: monto2(baseReferencia),
        base_actualizada: monto2(baseActualizada),
        tributo_omitido: monto2(tributoOmitido),
        mantenimiento_valor: monto2(mantenimientoValor),
        tributo_actualizado: monto2(tributoActualizado),
        dias_interes_4: diasTramo4,
        dias_interes_6: diasTramo6,
        dias_interes_10: diasTramo10,
        intereses_4: monto2(interes4),
        intereses_6: monto2(interes6),
        intereses_10: monto2(interes10),
        multa_ufv: multaUfv,
        total_bruto: monto2(totalBruto),
        porcentaje_ingresado: alicuota.porcentaje,
        alicuota_parentesco: alicuota.parentesco,
        recargos_pendientes: false,
        advertencia:
          'Simulación referencial basada en las fórmulas del Excel. No registra liquidación ni pago.',
      },
      base_imponible: monto2(baseActualizada),
      base_actualizada: monto2(baseActualizada),
      mantenimiento_valor: monto2(mantenimientoValor),
      tributo_actualizado: monto2(tributoActualizado),
      alicuota_aplicada: porcentaje.toFixed(4),
      tributo_omitido: monto2(tributoOmitido),
      interes_aplicado: vencido ? '4.0000 / 6.0000 / 10.0000' : '0.0000',
      intereses_4: monto2(interes4),
      intereses_6: monto2(interes6),
      intereses_10: monto2(interes10),
      intereses: monto2(intereses),
      multa: monto2(multa),
      multa_ufv: monto2(multaUfv),
      sancion_conducta: '0.00',
      exencion: '0.00',
      pago_a_cuenta: '0.00',
      total_bruto: monto2(totalBruto),
      deuda_tributaria: monto2(deudaTributaria),
      total_pagar: monto2(totalPagar),
      dias_mora: vencido
        ? diferenciaDias(fechaLimite, dto.fecha_liquidacion)
        : 0,
      fecha_limite_pago: fechaLimite,
      vigente: !vencido,
      puede_pagar: false,
      recargos_pendientes: false,
    };
  }

  async generarDocumentoImpresion(transmisionId: string): Promise<string> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        // ✅ CAMBIO: el titular ahora cuelga de tramite.personas (tramite_persona)
        tramite: {
          personas: {
            persona_natural: true,
            persona_juridica: true,
          },
        },
        subtipo_tramite: true,
        inmueble: true,
        mueble: true,
      },
    });
    if (!transmision)
      throw new NotFoundException('No se encontró la liquidación tributaria.');

    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { usuario: true },
      order: { fecha_calculo: 'DESC' },
    });
    if (!calculo)
      throw new BadRequestException(
        'Calcule la liquidación antes de generar la proforma.',
      );

    // ✅ CAMBIO: se resuelve el titular desde tramite.personas
    const titular =
      transmision.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;

    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;
    const nombre = personaNatural
      ? [
          personaNatural.nombres,
          personaNatural.apellido_paterno,
          personaNatural.apellido_materno,
        ]
          .filter(Boolean)
          .join(' ')
      : (personaJuridica?.razon_social ?? '—');
    const documento = personaNatural
      ? `${personaNatural.tipo_documento} ${personaNatural.numero_documento}${personaNatural.complemento ? `-${personaNatural.complemento}` : ''} ${personaNatural.expedido ?? ''}`.trim()
      : `NIT ${personaJuridica?.nit ?? '—'}`;
    const domicilio =
      personaNatural?.domicilio ?? personaJuridica?.domicilio ?? '—';
    const bien = transmision.inmueble
      ? {
          area:
            transmision.inmueble.zona ?? transmision.inmueble.localidad ?? '—',
          tipo: transmision.inmueble.tipo_inmueble ?? 'Inmueble',
          direccion: transmision.inmueble.direccion,
        }
      : transmision.mueble
        ? {
            area: '—',
            tipo: transmision.mueble.tipo_bien,
            direccion:
              [
                transmision.mueble.marca,
                transmision.mueble.modelo,
                transmision.mueble.placa,
              ]
                .filter(Boolean)
                .join(' · ') || transmision.mueble.descripcion,
          }
        : { area: '—', tipo: '—', direccion: '—' };
    const total = Number(calculo.total_pagar) || 0;
    const centavos = (Math.round(total * 100) % 100)
      .toString()
      .padStart(2, '0');
    const valorUfv = String(
      calculo.parametros_aplicados.ufv_valor_liquidacion ?? '—',
    );
    const titulo = /SUCES|HERENCIA|LEG[IÍ]TIMA/i.test(
      transmision.subtipo_tramite.nombre,
    )
      ? 'PROFORMA DE IMPUESTO DEPARTAMENTAL A LAS SUCESIONES GRATUITAS DE BIENES'
      : 'PROFORMA DE IMPUESTO DEPARTAMENTAL A LAS TRANSFERENCIAS';
    const escapar = (valor: string | number | null | undefined) =>
      String(valor ?? '—')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    const fechaLiquidacion = fechaFormatoBoliviano(
      transmision.fecha_liquidacion ?? calculo.fecha_calculo,
    );
    const fechaHecho = fechaFormatoBoliviano(transmision.fecha_hecho_generador);
    const nro = escapar(transmision.tramite.nro_tramite);
    const detalleBien = `<p><b>Área:</b> ${escapar(bien.area)}</p><p><b>Tipo de bien:</b> ${escapar(bien.tipo)}</p><p><b>Dirección del bien:</b> ${escapar(bien.direccion)}</p>`;
    const copia = (rotulo: string) => `<article class="copia">
      <header><h1>Gobierno Autónomo Departamental de La Paz</h1><p>Dirección Especial de Finanzas · Ventanilla Única de Trámites</p><h2>${escapar(titulo)}</h2><h2>N.º ${nro}</h2><p>Al ${escapar(fechaLiquidacion)} · Cotización UFV: ${escapar(valorUfv)}</p><small>Usuario: ${escapar(calculo.usuario?.username ?? '—')} · ${rotulo}</small></header>
      <section><p><b>Nombre del contribuyente o razón social:</b> ${escapar(nombre)}</p><p><b>CI o NIT:</b> ${escapar(documento)}</p><p><b>Domicilio del contribuyente:</b> ${escapar(domicilio)}</p></section>
      <section>${detalleBien}</section>
      <h3>Detalle deuda</h3><p class="total"><b>Total a pagar Bolivianos:</b><b>${escapar(new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(total))}</b></p>
      <p><b>Son:</b> ${escapar(numeroEnLetras(total))} ${centavos}/100 Bolivianos</p>
      <p class="nota"><b>Nota.-</b> Esta proforma debe ser cancelada dentro del plazo establecido en el Banco Unión. Vencido el plazo, el monto deberá ser recalculado.</p>
      <p class="nota">Esta proforma no tiene validez para trámites en Derechos Reales ni en Notarías de Fe Pública.</p>
      <footer>Hecho generador: ${escapar(fechaHecho)} · Generado el ${escapar(fechaFormatoBoliviano(new Date()))}</footer>
    </article>`;

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proforma ${nro}</title><style>
      *{box-sizing:border-box}body{margin:0;padding:22px;font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff}.hoja{display:grid;grid-template-columns:1fr 1fr;gap:34px;max-width:1100px;margin:0 auto}.copia{padding:8px 18px 18px;min-height:650px;font-size:14px;page-break-inside:avoid}.copia+ .copia{border-left:1px dashed #999;padding-left:28px}header{text-align:center;border-bottom:1px solid #999;padding-bottom:12px;margin-bottom:16px}header h1{font-size:16px;text-transform:uppercase;margin:3px}header h2{font-size:17px;margin:5px}header p{margin:5px}header small{display:block;text-align:right;font-size:10px}section{border-bottom:1px solid #999;padding:8px 0;margin-bottom:10px}section p{margin:7px 0}h3{text-align:center;font-size:14px;margin:16px 0 12px}.total{display:flex;justify-content:space-between;gap:12px}.nota{font-weight:700;margin-top:14px;line-height:1.25}footer{text-align:right;font-size:10px;margin-top:18px}.acciones{max-width:1100px;margin:0 auto 16px;text-align:right}.acciones button{padding:10px 20px;background:#174f68;color:white;border:0;border-radius:5px;font-weight:700;cursor:pointer}@media print{@page{size:A4 landscape;margin:10mm}body{padding:0}.hoja{max-width:none;gap:0}.copia{min-height:0;height:185mm;padding:4mm 8mm}.copia+.copia{padding-left:10mm}.acciones{display:none}}@media(max-width:700px){.hoja{grid-template-columns:1fr}.copia+.copia{border-left:0;border-top:1px dashed #999;padding:20px 18px}.copia{min-height:0}}
    </style></head><body><div class="acciones"><button onclick="window.print()" type="button">Imprimir proforma</button></div><main class="hoja">${copia('ORIGINAL')}${copia('COPIA')}</main></body></html>`;
  }

  async generarFormularioDeclaracion(transmisionId: string): Promise<string> {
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
    if (transmision.tramite.estado_tramite !== 'FINALIZADO') {
      throw new BadRequestException(
        'El formulario estará disponible cuando el trámite esté FINALIZADO.',
      );
    }

    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { alicuota: true, usuario: true },
      order: { fecha_calculo: 'DESC' },
    });
    if (!calculo)
      throw new BadRequestException(
        'No se encontró la liquidación tributaria asociada al trámite.',
      );

    const usuarioGenerador =
      calculo.usuario?.username ??
      (
        await this.usuarioRepository.findOne({
          where: { id: calculo.usuario_id },
        })
      )?.username ??
      '';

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
    if ((!pago || pago.estado_pago !== 'PAGADO') && !exencionValida)
      throw new BadRequestException(
        'El formulario estará disponible cuando el pago figure como PAGADO o la exención jurídica esté registrada.',
      );

    const inmueble = transmision.inmueble;
    const mueble = transmision.mueble;
    if (!inmueble && !mueble)
      throw new BadRequestException(
        'Registre el bien transmitido antes de imprimir la declaración jurada.',
      );

    const sujetos = await this.sujetoRepository.find({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { persona_natural: true, persona_juridica: true },
      order: { createdAt: 'ASC' },
    });

    // ✅ CAMBIO: el titular se resuelve desde tramite.personas
    const titular =
      transmision.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;

    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;

    const nombrePersona = (
      persona: typeof personaNatural,
      juridica: typeof personaJuridica,
    ) =>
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
    ) =>
      persona
        ? `${persona.tipo_documento ?? 'CI'} ${persona.numero_documento ?? ''}${persona.complemento ? `-${persona.complemento}` : ''} ${persona.expedido ?? ''}`.trim()
        : juridica?.nit
          ? `NIT ${juridica.nit}`
          : '';
    const nombreTitular = nombrePersona(personaNatural, personaJuridica);
    const documentoTitular = documentoPersona(personaNatural, personaJuridica);
    const beneficiarios = sujetos.filter((sujeto) =>
      /ADQUI|CESIONARIO|RECEPTOR|BENEFICIARIO|COMPRADOR/i.test(sujeto.rol),
    );
    const nombreBeneficiarios = beneficiarios.length
      ? beneficiarios
          .map((sujeto) =>
            nombrePersona(sujeto.persona_natural, sujeto.persona_juridica),
          )
          .filter(Boolean)
          .join(' / ')
      : nombreTitular;
    const documentoBeneficiarios = beneficiarios.length
      ? beneficiarios
          .map((sujeto) =>
            documentoPersona(sujeto.persona_natural, sujeto.persona_juridica),
          )
          .filter(Boolean)
          .join(' / ')
      : documentoTitular;
    const beneficiarioNatural = beneficiarios.find(
      (sujeto) => sujeto.persona_natural,
    )?.persona_natural;
    const beneficiarioJuridico = beneficiarios.find(
      (sujeto) => sujeto.persona_juridica,
    )?.persona_juridica;
    const escapar = (valor: unknown) =>
      String(valor ?? '—')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    const fecha = (valor: string | Date | null | undefined) =>
      fechaFormatoBoliviano(valor).replace(/-/g, '/');
    const dinero = (valor: unknown) => {
      const numero = Number(valor ?? 0);
      return `Bs ${new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number.isFinite(numero) ? numero : 0)}`;
    };
    const parametro = (nombre: string, alternativo: unknown = 0) =>
      calculo.parametros_aplicados[nombre] ?? alternativo;
    const casilla = (seleccionada: boolean) =>
      `<span class="check ${seleccionada ? 'checked' : ''}">${seleccionada ? '✓' : ''}</span>`;
    const actores = (rol: string) => {
      const grupo = sujetos.filter((sujeto) =>
        rol === 'ENAJENANTE'
          ? /ENAJEN|CEDENTE|TRANSMITENTE|VENDEDOR/i.test(sujeto.rol)
          : /ADQUI|CESIONARIO|RECEPTOR|BENEFICIARIO|COMPRADOR/i.test(
              sujeto.rol,
            ),
      );
      return grupo.length
        ? grupo
            .map((sujeto) => {
              const persona = sujeto.persona_natural;
              const juridica = sujeto.persona_juridica;
              return `<div class="actor"><b>${escapar(nombrePersona(persona, juridica))}</b><span>${escapar(documentoPersona(persona, juridica))} · Participación: ${escapar(sujeto.participacion)}%</span><span>Domicilio: ${escapar(persona?.domicilio ?? juridica?.domicilio ?? '—')}</span></div>`;
            })
            .join('')
        : '<div class="actor vacio">No registrado</div>';
    };
    const esInmueble = Boolean(inmueble);
    const formulario = esInmueble ? '01' : '02';
    const titulo = esInmueble
      ? 'Impuesto departamental a las sucesiones hereditarias y transmisiones gratuitas de bienes inmuebles'
      : 'Impuesto departamental a las sucesiones hereditarias y transmisiones gratuitas de bienes muebles, cuotas de capital y derechos';
    const tipoTransmision = String(
      calculo.parametros_aplicados.tipo_transmision ?? '',
    );
    const camposBien = esInmueble
      ? `<section><h3>III · Datos del inmueble que se transmite</h3><div class="grid two"><div class="field"><label>Número de inmueble</label><b>${escapar(inmueble?.numero_inmueble)}</b></div><div class="field"><label>Código catastral</label><b>${escapar(inmueble?.codigo_catastral)}</b></div><div class="field"><label>Folio real / matrícula</label><b>${escapar(inmueble?.folio_real)}</b></div><div class="field"><label>Tipo</label><b>${escapar(inmueble?.tipo_inmueble)}</b></div><div class="field"><label>Área</label><b>${casilla(/URBANO/i.test(inmueble?.zona ?? ''))} Urbano &nbsp; ${casilla(/RURAL/i.test(inmueble?.zona ?? ''))} Rural</b></div><div class="field"><label>Terreno / edificación</label><b>${escapar(inmueble?.tipo_inmueble)}</b></div><div class="field"><label>Departamento / provincia / municipio</label><b>${escapar([inmueble?.municipio?.provincia?.nombre, inmueble?.municipio?.nombre].filter(Boolean).join(' · '))}</b></div><div class="field"><label>Localidad / zona</label><b>${escapar([inmueble?.localidad, inmueble?.zona].filter(Boolean).join(' · '))}</b></div><div class="field wide"><label>Dirección del inmueble</label><b>${escapar(inmueble?.direccion)}</b></div><div class="field"><label>Fecha de transmisión o enajenación</label><b>${escapar(fecha(transmision.fecha_hecho_generador))}</b></div><div class="field"><label>Superficie total</label><b>${escapar(inmueble?.superficie_total)} ${escapar(inmueble?.unidad_medida ?? 'm²')}</b></div><div class="field"><label>Superficie transmitida</label><b>${escapar(transmision.superficie_trans ?? inmueble?.superficie_transferida)} ${escapar(inmueble?.unidad_medida ?? 'm²')}</b></div></div></section>`
      : `<section><h3>III · Datos del mueble registrable que se transmite</h3><div class="grid two"><div class="field"><label>Tipo de bien</label><b>${escapar(mueble?.tipo_bien)}</b></div><div class="field"><label>Número de registro</label><b>${escapar(mueble?.numero_mueble)}</b></div><div class="field"><label>Marca</label><b>${escapar(mueble?.marca)}</b></div><div class="field"><label>Modelo / año</label><b>${escapar([mueble?.modelo, mueble?.anio].filter(Boolean).join(' / '))}</b></div><div class="field"><label>Matrícula</label><b>${escapar(mueble?.matricula)}</b></div><div class="field"><label>N.º de placa</label><b>${escapar(mueble?.placa)}</b></div><div class="field"><label>Motor / potencia / cilindrada</label><b>${escapar([mueble?.potencia_motor, mueble?.cilindrada].filter(Boolean).join(' / '))}</b></div><div class="field"><label>Chasis / material</label><b>${escapar(mueble?.material_construccion)}</b></div><div class="field"><label>Aeronave / eslora</label><b>${escapar(mueble?.eslora)}</b></div><div class="field"><label>Fecha de transmisión o enajenación</label><b>${escapar(fecha(transmision.fecha_hecho_generador))}</b></div><div class="field"><label>Procedencia</label><b>${escapar(mueble?.procedencia)}</b></div><div class="field wide"><label>Descripción</label><b>${escapar(mueble?.descripcion)}</b></div></div></section>`;
    const alicuota = Number(
      calculo.alicuota_aplicada ?? calculo.alicuota?.porcentaje ?? 0,
    );
    const calculoHtml = `<section><h3>V · Liquidación del impuesto a pagar</h3><table class="tax"><tbody><tr><td>Base imponible declarada</td><td>${dinero(transmision.base_imponible_dec)}</td></tr><tr><td>Base imponible documental</td><td>${dinero(transmision.base_imponible_doc)}</td></tr><tr><td>Base imponible actualizada</td><td>${dinero(parametro('base_actualizada', calculo.base_imponible))}</td></tr><tr><td>Impuesto determinado / tributo omitido</td><td>${dinero(calculo.tributo_omitido)}</td></tr><tr><td>Alícuota aplicada (${escapar(calculo.alicuota?.parentesco ?? '')} · ${escapar(alicuota)}%)</td><td>${dinero(calculo.tributo_omitido)}</td></tr><tr><td>Intereses</td><td>${dinero(calculo.intereses)}</td></tr><tr><td>Multa / sanción</td><td>${dinero(calculo.multa)}</td></tr><tr><td>Otros accesorios</td><td>${dinero(calculo.exencion)}</td></tr><tr><td>Pagos a cuenta</td><td>${dinero(calculo.pago_a_cuenta)}</td></tr><tr><td>Deuda tributaria</td><td>${escapar(calculo.deuda_tributaria)}</td></tr><tr class="sum"><td>TOTAL A PAGAR (Bs.)</td><td>${dinero(calculo.total_pagar)}</td></tr></tbody></table><div class="grid two compact"><div class="field"><label>Fecha de liquidación</label><b>${escapar(fecha(transmision.fecha_liquidacion ?? calculo.fecha_calculo))}</b></div><div class="field"><label>Fecha límite de pago</label><b>${escapar(fecha(calculo.fecha_limite_pago))}</b></div><div class="field"><label>${exencionValida ? 'Estado' : 'Pago registrado'}</label><b>${exencionValida ? 'EXENCIÓN · SIN PAGO' : `${dinero(pago?.monto)} · PAGADO`}</b></div><div class="field"><label>Comprobante</label><b>${escapar(exencionValida ? 'No aplica' : pago?.nro_comprobante)}</b></div></div></section>`;
    const tipoContribuyente =
      (beneficiarioNatural ?? (!beneficiarios.length && personaNatural))
        ? 'PERSONA NATURAL / EMPRESA UNIPERSONAL'
        : 'PERSONA JURÍDICA';
    const domicilioBeneficiario =
      beneficiarioNatural?.domicilio ??
      beneficiarioJuridico?.domicilio ??
      personaNatural?.domicilio ??
      personaJuridica?.domicilio;
    const telefonoBeneficiario =
      beneficiarioNatural?.telefono ??
      beneficiarioJuridico?.telefono ??
      personaNatural?.telefono ??
      personaJuridica?.telefono;
    const nombreArchivoTitulo = escapar(titulo.toLocaleUpperCase('es-BO'));
    const cuentaBancaria = exencionValida
      ? 'No aplica · Exención tributaria'
      : pago
      ? `${pago.cuenta_bancaria?.nro_cuenta ?? ''} · ${pago.cuenta_bancaria?.nombre_cuenta ?? ''}`.trim()
      : '';
    if (inmueble) {
      const actoresPorRol = (rol: 'cedente' | 'adquirente') =>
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
      return await this.generarFormularioVectorial({
        nroTramite: transmision.tramite.nro_tramite,
        tipoTramite: transmision.tramite.tipo_tramite.nombre,
        transmisionId: transmision.id,
        fechaLiquidacion: fecha(
          transmision.fecha_liquidacion ?? calculo.fecha_calculo,
        ),
        tipoTransmision,
        nombreBeneficiario: nombreBeneficiarios,
        domicilioBeneficiario: domicilioBeneficiario ?? '',
        documentoBeneficiario: documentoBeneficiarios,
        telefonoBeneficiario: telefonoBeneficiario ?? '',
        beneficiarioNatural: Boolean(
          beneficiarioNatural ?? (!beneficiarios.length && personaNatural),
        ),
        usuarioGenerador,
        cedentes: actoresPorRol('cedente'),
        adquirentes: actoresPorRol('adquirente'),
        esInmueble: true,
      mueble: {
        tipoBien: '',
        numeroMueble: '',
        descripcion: '',
        matricula: '',
        marca: '',
        modelo: '',
        anio: '',
        placa: '',
        eslora: '',
        materialConstruccion: '',
        potenciaMotor: '',
        cilindrada: '',
        procedencia: '',
        fechaTransmision: '',
        tipoCasco: '',
        tipoVehiculo: '',
      },
        inmueble: {
          zona: inmueble.zona ?? '',
          localidad: inmueble.localidad ?? inmueble.municipio?.nombre ?? '',
          tipo: inmueble.tipo_inmueble ?? '',
          direccion: inmueble.direccion ?? '',
          folioReal: inmueble.folio_real ?? '',
          fechaTransmision: fecha(transmision.fecha_hecho_generador),
          superficieTotal:
            `${inmueble.superficie_total ?? ''} ${inmueble.unidad_medida ?? ''}`.trim(),
          superficieTransferida:
            `${transmision.superficie_trans ?? inmueble.superficie_transferida ?? ''} ${inmueble.unidad_medida ?? ''}`.trim(),
        },
        alicuota,
        baseDeclarada: Number(transmision.base_imponible_dec ?? 0),
        baseActualizada: Number(
          parametro('base_actualizada', calculo.base_imponible),
        ),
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
      });
    }

    const actoresPorRolMueble = (rol: 'cedente' | 'adquirente') =>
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
    return await this.generarFormularioVectorial({
      nroTramite: transmision.tramite.nro_tramite,
      tipoTramite: transmision.tramite.tipo_tramite.nombre,
      transmisionId: transmision.id,
      fechaLiquidacion: fecha(
        transmision.fecha_liquidacion ?? calculo.fecha_calculo,
      ),
      tipoTransmision,
      nombreBeneficiario: nombreBeneficiarios,
      domicilioBeneficiario: domicilioBeneficiario ?? '',
      documentoBeneficiario: documentoBeneficiarios,
      telefonoBeneficiario: telefonoBeneficiario ?? '',
      beneficiarioNatural: Boolean(
        beneficiarioNatural ?? (!beneficiarios.length && personaNatural),
      ),
      usuarioGenerador,
      cedentes: actoresPorRolMueble('cedente'),
      adquirentes: actoresPorRolMueble('adquirente'),
      esInmueble: false,
      inmueble: {
        zona: '',
        localidad: '',
        tipo: '',
        direccion: '',
        folioReal: '',
        fechaTransmision: '',
        superficieTotal: '',
        superficieTransferida: '',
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
      baseActualizada: Number(
        parametro('base_actualizada', calculo.base_imponible),
      ),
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
    });
  }

  private async generarFormularioVectorial(datos: {
    nroTramite: string;
    tipoTramite: string;
    transmisionId: string;
    fechaLiquidacion: string;
    tipoTransmision: string;
    nombreBeneficiario: string;
    domicilioBeneficiario: string;
    documentoBeneficiario: string;
    telefonoBeneficiario: string;
    beneficiarioNatural: boolean;
    usuarioGenerador: string;
    cedentes: { nombre: string; domicilio: string; participacion: string }[];
    adquirentes: { nombre: string; domicilio: string; participacion: string }[];
    // El formulario es 01 para inmueble y 02 para mueble; comparten plantilla.
    esInmueble: boolean;
    inmueble: {
      zona: string;
      localidad: string;
      tipo: string;
      direccion: string;
      folioReal: string;
      fechaTransmision: string;
      superficieTotal: string;
      superficieTransferida: string;
    };
    mueble: {
      tipoBien: string;
      numeroMueble: string;
      descripcion: string;
      matricula: string;
      marca: string;
      modelo: string;
      anio: string;
      placa: string;
      eslora: string;
      materialConstruccion: string;
      potenciaMotor: string;
      cilindrada: string;
      procedencia: string;
      fechaTransmision: string;
      tipoCasco: string;
      tipoVehiculo: string;
    };
    alicuota: number;
    baseDeclarada: number;
    baseActualizada: number;
    impuestoDeterminado: number;
    exencion: number;
    pagosCuenta: number;
    tributoOmitido: number;
    otrosAccesorios: number;
    intereses: number;
    multa: number;
    deudaUfv: number;
    totalPagar: number;
    observaciones: string;
  }): Promise<string> {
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
        Math.max(9, ancho / Math.max(contenido.length * 0.54, 1)),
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
      `${caja(x, y, ancho, 25, '#caa24c')}${numero ? `<circle cx="${x - 12}" cy="${y + 12.5}" r="11" fill="#caa24c"/><text x="${x - 12}" y="${y + 16}" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">${numero}</text>` : ''}${texto(x + ancho / 2, y + 18, ancho - 14, titulo, 16, 700, 'middle')}`;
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

    const totalFilasActuantes = datos.esInmueble ? 6 : 5;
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
        const y = 251 + indice * 21;
        return [
          texto(
            43,
            y + 15,
            276,
            cedentes
              .map((item) => item.nombre)
              .filter(Boolean)
              .join(' / '),
            12,
          ),
          texto(
            335,
            y + 15,
            212,
            cedentes
              .map((item) => item.domicilio)
              .filter(Boolean)
              .join(' / '),
            11,
          ),
          texto(
            563,
            y + 15,
            59,
            cedentes
              .map((item) => item.participacion)
              .filter(Boolean)
              .join(' / '),
            10,
          ),
          texto(
            638,
            y + 15,
            276,
            adquirentes
              .map((item) => item.nombre)
              .filter(Boolean)
              .join(' / '),
            12,
          ),
          texto(
            930,
            y + 15,
            212,
            adquirentes
              .map((item) => item.domicilio)
              .filter(Boolean)
              .join(' / '),
            11,
          ),
          texto(
            1158,
            y + 15,
            74,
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
        y: 439,
        label: 'Base Imponible Declarada',
        valor: dinero(datos.baseDeclarada),
      },
      {
        y: 461,
        label: 'Base Imponible Actualizada',
        valor: dinero(datos.baseActualizada),
      },
      {
        y: 483,
        label: 'Impuesto Determinado',
        valor: dinero(datos.impuestoDeterminado),
      },
      { y: 505, label: 'Exención', valor: dinero(datos.exencion) },
      {
        y: 549,
        label: 'Pagos a Cuenta Realizados en Declaración jurada anterior',
        valor: dinero(datos.pagosCuenta),
      },
      { y: 593, label: 'Tributo Omitido', valor: dinero(datos.tributoOmitido) },
      {
        y: 615,
        label: 'Otros Accesorios (si corresponde) (**)',
        valor: dinero(datos.otrosAccesorios),
      },
      { y: 637, label: 'Intereses', valor: dinero(datos.intereses) },
      { y: 659, label: 'Multa por Incumplimiento', valor: dinero(datos.multa) },
      {
        y: 681,
        label: 'TOTAL DEUDA TRIBUTARIA (UFV)',
        valor: dinero(datos.deudaUfv),
        negrita: true,
      },
      {
        y: 703,
        label: 'TOTAL A PAGAR BOLIVIANOS (Bs)',
        valor: dinero(datos.totalPagar),
        negrita: true,
      },
    ];
    const cuerpoTabla = lineasTabla
      .map((fila, indice) => {
        const y = fila.y;
        const tamano = fila.negrita ? 13 : indice === 4 ? 10.5 : 12;
        return `${texto(579, y, 230, fila.label, tamano, fila.negrita ? 700 : 400)}${texto(993, y, 176, fila.valor, 13, fila.negrita ? 700 : 400, 'end')}`;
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
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1277 789" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%"><g transform="translate(20, 0)">
      <rect width="1277" height="789" fill="#fff"/>
      ${caja(35, 24, 1205, 744)}
      <image href="${this.getEscudoDataUri()}" x="308" y="116" width="660" height="640" preserveAspectRatio="xMidYMid meet" style="opacity:0.06"/>
      ${caja(45, 28, 136, 66)}${texto(53, 48, 120, 'FORMULARIO Nº', 15, 700)}${texto(113, 91, 90, datos.esInmueble ? '01' : '02', 47, 500, 'middle')}
      ${texto(185, 43, 120, 'El presente formulario', 13)}${texto(185, 59, 120, 'se considera', 13)}${texto(185, 75, 120, 'Declaración Jurada', 13)}
      ${texto(672, 43, 700, 'IMPUESTO DEPARTAMENTAL A LAS SUCESIONES', 21, 700, 'middle')}${texto(672, 64, 840, 'HEREDITARIAS Y TRANSMISIONES GRATUITAS DE BIENES (IDTGB)', 21, 700, 'middle')}${texto(672, 87, 700, datos.esInmueble ? 'CESIÓN DE BIENES INMUEBLES' : 'CESIÓN DE BIENES MUEBLES, CUOTAS DE CAPITAL Y DERECHOS', 22, 700, 'middle')}
      <image href="${this.getLogoDataUri()}" x="1128" y="16" width="104" height="104" preserveAspectRatio="xMidYMid meet"/>
      ${linea(35, 108, 1240, 108)}${linea(35, 132, 1240, 132)}${linea(35, 154, 1240, 154)}${linea(35, 176, 1240, 176)}
      <circle cx="23" cy="120" r="11" fill="#caa24c"/><text x="23" y="124" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">I</text>
      ${linea(210, 108, 210, 132)}${linea(294, 108, 294, 132)}${linea(405, 108, 405, 132)}${linea(520, 108, 520, 132)}${linea(748, 108, 748, 132)}${linea(884, 108, 884, 132)}
      ${texto(48, 125, 160, 'FECHA DE LIQUIDACIÓN', 13)}${texto(216, 125, 30, 'DÍA:', 12)}${texto(300, 125, 38, 'MES:', 12)}${texto(411, 125, 38, 'AÑO:', 12)}
      ${texto(50, 149, 340, 'NOMBRE Y APELLIDO O RAZÓN SOCIAL DEL BENEFICIARIO:', 12)}${texto(50, 171, 300, 'DOMICILIO LEGAL DEL BENEFICIARIO:', 12)}
      ${texto(50, 192, 70, 'C.I./NIT:', 12)}${texto(303, 192, 145, 'TELÉFONO/CELULAR:', 12)}${texto(626, 192, 330, 'PERSONA NATURAL / EMPRESA UNIPERSONAL', 12)}${texto(1009, 192, 150, 'PERSONA JURÍDICA:', 12)}
      ${linea(297, 176, 297, 196)}${linea(622, 176, 622, 196)}${linea(999, 176, 999, 196)}
      ${texto(249, 126, 38, diaLiquidacion, 13, 600)}${texto(343, 126, 54, mesLiquidacion, 13, 600)}${texto(455, 126, 52, anioLiquidacion, 13, 600)}
      ${marca(715, 111, /ENTRE_VIVOS/i.test(datos.tipoTransmision))}${texto(530, 126, 176, 'TRANSMISIÓN ENTRE VIVOS', 12)}${marca(840, 111, /SUCESION/i.test(datos.tipoTransmision))}${texto(759, 126, 76, 'SUCESIÓN', 12)}      ${texto(892, 126, 260, `NÚMERO DE TRÁMITE: ${datos.nroTramite}`, 12)}${texto(892, 148, 260, `TIPO DE TRÁMITE: ${datos.tipoTramite}`, 12)}${texto(892, 126, 260, `NÚMERO DE TRÁMITE: ${datos.nroTramite}`, 12)}${texto(892, 148, 260, `TIPO DE TRÁMITE: ${datos.tipoTramite}`, 12)}${texto(892, 148, 260, `TIPO DE TRÁMITE: ${datos.tipoTramite}`, 12)}
      ${texto(400, 149, 805, datos.nombreBeneficiario, 13, 500)}${texto(285, 171, 920, datos.domicilioBeneficiario, 12)}${texto(125, 192, 165, datos.documentoBeneficiario, 12)}${texto(454, 192, 160, datos.telefonoBeneficiario, 12)}${marca(965, 180, datos.beneficiarioNatural)}${marca(1180, 180, !datos.beneficiarioNatural)}
      ${banda(35, 196, 1205, 'DATOS DE LOS ACTUANTES EN LA OPERACIÓN', 'II')}
      ${linea(35, 226, 1240, 226)}${linea(35, 249, 1240, 249)}${linea(35, 271, 1240, 271)}${linea(35, 293, 1240, 293)}${linea(35, 315, 1240, 315)}${linea(35, 337, 1240, 337)}${linea(35, 359, 1240, 359)}${datos.esInmueble ? linea(35, 375, 1240, 375) : ''}
      ${linea(327, 226, 327, 375)}${linea(555, 226, 555, 375)}${linea(630, 226, 630, 375)}${linea(922, 226, 922, 375)}${linea(1150, 226, 1150, 375)}
      ${texto(181, 244, 282, 'ENAJENANTE O CEDENTE', 12, 400, 'middle')}${texto(441, 244, 218, 'DOMICILIO', 12, 400, 'middle')}${texto(592, 244, 70, 'Participación %', 11, 400, 'middle')}${texto(776, 244, 282, 'ADQUIRIENTES O CESIONARIOS', 12, 400, 'middle')}${texto(1036, 244, 218, 'DOMICILIO', 12, 400, 'middle')}${texto(1195, 244, 80, 'Participación %', 11, 400, 'middle')}
      ${filasActuantes}
      ${banda(35, datos.esInmueble ? 375 : 354, 530, tituloSeccionIII, 'III')}${caja(607, datos.esInmueble ? 375 : 354, 633, 25, '#fff')}<circle cx="593" cy="${(datos.esInmueble ? 375 : 354) + 12.5}" r="11" fill="#caa24c"/><text x="593" y="${(datos.esInmueble ? 375 : 354) + 16}" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">IV</text>${texto(615, (datos.esInmueble ? 375 : 354) + 18, 620, 'NÚMERO DE ORDEN Y/O TRÁMITE EN CASO DE RECTIFICACIÓN:', 13, 700, 'start')}
      ${
        datos.esInmueble
          ? `
      ${linea(35, 400, 565, 400)}${linea(35, 422, 565, 422)}${linea(35, 444, 565, 444)}${linea(35, 475, 565, 475)}${linea(35, 497, 565, 497)}${linea(35, 519, 565, 519)}${linea(35, 541, 565, 541)}
      ${/* Cierres verticales de los campos de la sección III (inmueble) */ ''}
      ${linea(35, 400, 35, 541)}${linea(232, 400, 232, 422)}${linea(565, 400, 565, 541)}
      ${linea(148, 422, 148, 444)}${linea(261, 422, 261, 444)}${linea(432, 422, 432, 444)}
      ${linea(278, 497, 278, 541)}${linea(361, 497, 361, 519)}${linea(465, 497, 465, 519)}
      ${texto(49, 417, 65, 'URBANO', 12)}${marca(104, 402, /URBANO/i.test(datos.inmueble.zona))}${texto(148, 417, 55, 'RURAL', 12)}${marca(193, 402, /RURAL/i.test(datos.inmueble.zona))}${texto(240, 417, 151, 'Ciudad o Localidad:', 12)}
      ${texto(49, 439, 72, 'Terreno', 12)}${marca(105, 424, /TERRENO/i.test(datos.inmueble.tipo))}${texto(157, 439, 43, 'Casa', 12)}${marca(204, 424, /CASA|VIVIENDA/i.test(datos.inmueble.tipo))}${texto(269, 439, 97, 'Departamento:', 12)}${marca(365, 424, /DEPARTAMENTO/i.test(datos.inmueble.tipo))}${texto(440, 439, 50, 'Otros', 12)}${marca(496, 424, /OTRO/i.test(datos.inmueble.tipo))}
      ${texto(50, 461, 75, 'Dirección:', 12)}${texto(50, 491, 220, 'Folio Real/Tja.Prop./Testimonio:', 12)}${texto(50, 513, 220, 'Fecha de Transmisión o Enajenación', 12)}${texto(286, 513, 42, 'Día:', 12)}${texto(369, 513, 52, 'Mes:', 12)}${texto(473, 513, 52, 'Año:', 12)}${texto(50, 535, 120, 'Superficie Total:', 12)}${texto(286, 535, 160, 'Superficie Transferida:', 12)}
      ${texto(390, 417, 164, datos.inmueble.localidad, 13)}${texto(117, 461, 430, datos.inmueble.direccion, 13)}${texto(280, 491, 268, datos.inmueble.folioReal, 13)}${texto(329, 513, 30, diaHecho, 13)}${texto(415, 513, 42, mesHecho, 13)}${texto(515, 513, 45, anioHecho, 13)}${texto(180, 535, 88, datos.inmueble.superficieTotal, 12)}${texto(445, 535, 110, datos.inmueble.superficieTransferida, 12)}
      `
          : `
        ${
          /* Formulario 02 (mueble): la tabla II tiene 5 filas, así que las
           bandas III/IV suben a y=354 y este bloque arranca en y=382,
           dejando espacio abajo para CUOTAS CAPITAL sin solaparse.
           La casilla de CUOTAS CAPITAL queda VACÍA. */ ''
        }
      ${linea(35, 382, 565, 382)}
      ${texto(49, 396, 120, 'MOTONAVE: Tipo de Casco:', 11)}${texto(190, 396, 130, esMotonave ? datos.mueble.tipoCasco : '', 12)}${linea(330, 382, 330, 404)}${texto(340, 396, 60, 'Eslora:', 11)}${texto(410, 396, 120, esMotonave ? datos.mueble.eslora : '', 12)}
      ${linea(35, 404, 565, 404)}
      ${texto(49, 418, 120, 'Mat. Construcción:', 11)}${texto(180, 418, 150, esMotonave ? datos.mueble.materialConstruccion : '', 12)}
      ${linea(35, 426, 565, 426)}
      ${texto(49, 440, 130, 'Potencia del Motor:', 11)}${texto(190, 440, 120, esMotonave ? datos.mueble.potenciaMotor : '', 12)}${linea(330, 426, 330, 448)}${texto(340, 440, 80, 'Matrícula:', 11)}${texto(430, 440, 120, esMotonave ? datos.mueble.matricula : '', 12)}
      ${linea(35, 448, 565, 448)}
      ${texto(49, 462, 120, 'AERONAVE: Marca:', 11)}${texto(180, 462, 150, esAeronave ? datos.mueble.marca : '', 12)}
      ${linea(35, 470, 565, 470)}
      ${texto(49, 484, 120, 'Modelo:', 11)}${texto(130, 484, 180, esAeronave ? datos.mueble.modelo : '', 12)}${linea(330, 470, 330, 492)}${texto(340, 484, 80, 'Matrícula:', 11)}${texto(430, 484, 120, esAeronave ? datos.mueble.matricula : '', 12)}
      ${linea(35, 492, 565, 492)}
      ${texto(49, 506, 120, 'VEHÍCULO: Tipo:', 11)}${texto(180, 506, 130, esVehiculo ? datos.mueble.tipoVehiculo : '', 12)}${linea(330, 492, 330, 514)}${texto(340, 506, 80, 'Marca:', 11)}${texto(420, 506, 120, esVehiculo ? datos.mueble.marca : '', 12)}
      ${linea(35, 514, 565, 514)}
      ${texto(49, 528, 120, 'Modelo:', 11)}${texto(130, 528, 180, esVehiculo ? datos.mueble.modelo : '', 12)}${linea(330, 514, 330, 536)}${texto(340, 528, 80, 'Cilindrada:', 11)}${texto(430, 528, 120, esVehiculo ? datos.mueble.cilindrada : '', 12)}
      ${linea(35, 536, 565, 536)}
      ${texto(49, 550, 120, 'Procedencia:', 11)}${texto(150, 550, 160, esMotonave || esAeronave || esVehiculo ? datos.mueble.procedencia : '', 12)}${linea(330, 536, 330, 558)}${texto(340, 550, 90, 'N° de Placa:', 11)}${texto(440, 550, 110, esMotonave || esAeronave || esVehiculo ? datos.mueble.placa : '', 12)}
      ${banda(35, 558, 530, 'CUOTAS CAPITAL, OTROS BIENES MUEBLES Y DERECHOS (Sujeto a registro)')}
      ${caja(35, 586, 530, 20)}${!esMotonave && !esAeronave && !esVehiculo ? texto(45, 600, 510, datos.mueble.descripcion, 11) : ''}
      ${linea(35, 606, 565, 606)}
      ${texto(49, 618, 220, 'Fecha de Transmisión o Enajenación', 11)}${texto(278, 618, 42, 'Día:', 11)}${texto(361, 618, 52, 'Mes:', 11)}${texto(465, 618, 52, 'Año:', 11)}
      ${texto(329, 618, 30, diaHecho, 12)}${texto(415, 618, 42, mesHecho, 12)}${texto(515, 618, 45, anioHecho, 12)}
      ${linea(35, 624, 565, 624)}
      ${
        /* Formulario 02: 3 alícuotas SIN título de banda. Se suben para quedar
           a la altura de la zona baja del formulario (Son:/Observaciones). */ ''
      }
      ${linea(35, 655, 565, 655)}${linea(211, 624, 211, 655)}${linea(378, 624, 378, 655)}
      ${texto(51, 634, 140, 'Ascendientes,', 12)}${texto(51, 648, 140, 'descendientes y cónyuges (1%)', 11)}${marca(183, 638, datos.alicuota <= 1)}
      ${texto(222, 634, 140, 'Hermanos y sus', 12)}${texto(222, 648, 140, 'descendientes (10%)', 11)}${marca(350, 638, datos.alicuota > 1 && datos.alicuota <= 10)}
      ${texto(389, 634, 140, 'Otros Colaterales y', 12)}${texto(389, 648, 140, 'Transmisiones Gratuitas (20%)', 10)}${marca(517, 638, datos.alicuota > 10)}
      `
      }
      ${/* Formulario 01 (inmueble): bloque ALÍCUOTAS DEL IMPUESTO con banda y 3 checks */ ''}
      ${
        datos.esInmueble
          ? `
      ${banda(35, 541, 530, 'ALÍCUOTAS DEL IMPUESTO')}
      ${linea(35, 565, 565, 565)}${linea(35, 618, 565, 618)}${linea(211, 565, 211, 618)}${linea(378, 565, 378, 618)}
      ${texto(51, 583, 145, 'Ascendientes,', 12)}${texto(51, 598, 145, 'descendientes y', 12)}${texto(51, 612, 145, 'cónyuges (1%)', 12)}${marca(185, 595, datos.alicuota <= 1)}
      ${texto(222, 583, 150, 'Hermanos y sus', 12)}${texto(222, 598, 150, 'descendientes (10%)', 12)}${marca(352, 595, datos.alicuota > 1 && datos.alicuota <= 10)}
      ${texto(389, 583, 160, 'Otros Colaterales y', 12)}${texto(389, 598, 160, 'Transmisiones Gratuitas', 12)}${texto(389, 612, 130, '(20%)', 12)}${marca(517, 595, datos.alicuota > 10)}
      `
          : ''
      }
      ${texto(48, datos.esInmueble ? 635 : 672, 500, 'JURO LA EXACTITUD DE LA PRESENTE DECLARACIÓN (Parágrafo I, Art. 78 Ley Nº 2492)', 11)}${linea(175, datos.esInmueble ? 707 : 727, 388, datos.esInmueble ? 707 : 727)}${texto(281, datos.esInmueble ? 722 : 737, 230, 'Firma del sujeto pasivo o tercer responsable', 12, 400, 'middle')}${texto(45, datos.esInmueble ? 741 : 748, 100, 'Aclaración de Firma:', 11)}${linea(140, datos.esInmueble ? 743 : 750, 555, datos.esInmueble ? 743 : 750)}${texto(45, datos.esInmueble ? 762 : 761, 35, 'C.I.:', 11)}${linea(82, datos.esInmueble ? 764 : 763, 555, datos.esInmueble ? 764 : 763)}
      ${/* Bloque V: título con ancho suficiente para no cortar la "R", e IMPORTES más angosto. */ ''}
      ${/* Título V: banda ancha hasta x=860 y texto con fuente 13 (banda usa 16 fijo, así que se dibuja aparte). */ ''}
      ${caja(573, 400, 287, 25, '#caa24c')}
      <circle cx="590" cy="412.5" r="11" fill="#caa24c" stroke="#fff" stroke-width="2"/><text x="590" y="416" text-anchor="middle" font-family="Arial" font-size="12" font-weight="700" fill="#fff">V</text>
      ${texto(730, 417, 270, 'LIQUIDACIÓN DEL IMPUESTO A PAGAR', 13, 700, 'middle')}${caja(860, 400, 140, 25, '#caa24c')}${texto(930, 418, 130, 'IMPORTES', 14, 700, 'middle')}
      ${linea(573, 425, 1000, 425)}${linea(573, 443, 1000, 443)}${linea(573, 465, 1000, 465)}${linea(573, 487, 1000, 487)}${linea(573, 509, 1000, 509)}${texto(579, 526, 260, 'PAGOS A CUENTA', 13, 700)}${linea(573, 531, 1000, 531)}${linea(573, 553, 1000, 553)}${texto(579, 570, 280, 'LIQUIDACIÓN DE LA DEUDA TRIBUTARIA (*)', 13, 700)}${linea(573, 575, 1000, 575)}${linea(573, 597, 1000, 597)}${linea(573, 619, 1000, 619)}${linea(573, 641, 1000, 641)}${linea(573, 663, 1000, 663)}${linea(573, 685, 1000, 685)}${linea(573, 707, 1000, 707)}${/* Línea vertical del importe solo en filas de datos. */ ''}${linea(860, 421, 860, 509)}${linea(860, 531, 860, 553)}${linea(860, 575, 860, 707)}
      ${/* Cuadrante del sello: se alarga hacia abajo hasta la línea de Observaciones (y=765). */ ''}
      ${caja(1000, 400, 240, 365)}
      ${caja(1065, 415, 110, 110, '#fff')}
      ${qrDataUri ? `<image href="${qrDataUri}" x="1065" y="415" width="110" height="110" preserveAspectRatio="xMidYMid meet"/>` : `${texto(1120, 460, 100, 'QR', 28, 700, 'middle')}${texto(1120, 480, 100, 'verificación', 9, 400, 'middle')}`}
      ${texto(1120, 545, 200, 'Escanee para verificar', 10, 400, 'middle')}
      ${texto(1120, 557, 200, 'la autenticidad del formulario', 10, 400, 'middle')}
      ${texto(1120, 720, 220, 'Sello del Gobierno Autónomo', 12, 400, 'middle')}
      ${texto(1120, 734, 220, 'Departamental de La Paz', 12, 400, 'middle')}
      ${cuerpoTabla}
      ${texto(579, 741, 70, 'Son:', 12)}${linea(611, 743, 998, 743)}${texto(1000, 741, 60, 'Bolivianos.', 12, 400, 'end')}${texto(615, 738, 380, `${numeroEnLetras(datos.totalPagar)} ${String(Math.round((Math.abs(datos.totalPagar) % 1) * 100)).padStart(2, '0')}/100`, 10)}
      ${texto(579, 761, 110, 'Observaciones:', 12)}${linea(668, 763, 1230, 763)}${texto(670, 761, 552, datos.observaciones, 11)}${linea(573, 765, 1240, 765)}
      ${linea(573, 421, 573, 707)}${linea(1000, 400, 1000, 707)}
      ${texto(40, 778, 420, '(*) La deuda tributaria será determinada posterior a la fecha de vencimiento.', 7, 400, 'start')}${texto(40, 787, 420, '(**) Se determinarán los accesorios correspondientes de acuerdo a la ley vigente en el que se dio el Hecho Generador.', 7, 400, 'start')}${texto(637.5, 783, 400, datos.usuarioGenerador || '—', 7, 400, 'middle')}${texto(1230, 783, 150, fechaFormatoBoliviano(new Date()), 7, 400, 'end')}
    </svg>`;
    const numeroFormulario = datos.esInmueble ? '01' : '02';
    const tituloFormulario = datos.esInmueble
      ? 'Formulario 01'
      : 'Formulario 02';
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tituloFormulario} · ${esc(datos.nroTramite)}</title><style id="page-size">@page{size:330mm 216mm;margin:0}</style><style>*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font-family:Arial,Helvetica,sans-serif;width:100%;height:100%;overflow:hidden}.hoja{width:100%;height:100%;margin:0;padding:0;display:flex;align-items:center;justify-content:center;overflow:hidden}svg{display:block;width:100%;height:100%;max-height:100%;object-fit:contain;preserveAspectRatio:xMidYMid meet}@media print{html,body{width:100%;height:100%;margin:0;padding:0;overflow:hidden}.hoja{width:100%;height:100%;margin:0;padding:0;display:flex;align-items:center;justify-content:center;overflow:hidden}.hoja svg{width:100%!important;height:100%!important;max-height:none!important}header,footer,nav{display:none!important}}</style></head><body><main class="hoja">${svg}</main></body></html>`;
  }

  private async calcularFechaLimite(
    fechaHecho: string,
    tipo: CalcularCalculoTributarioDto['tipo_transmision'],
  ): Promise<string> {
    if (tipo === 'SUCESION') return sumarDias(fechaHecho, 90);

    let fecha = fechaHecho;
    let habiles = 0;
    const finConsulta = sumarDias(fechaHecho, 20);
    const excepciones = await this.calendarioRepository.find({
      where: {
        fecha: Between(fechaHecho, finConsulta),
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });
    const porFecha = new Map(
      excepciones.map((dia) => [dia.fecha, dia.dia_habil]),
    );
    let intentos = 0;
    while (habiles < 5 && intentos < 365) {
      intentos += 1;
      fecha = sumarDias(fecha, 1);
      const diaSemana = new Date(`${fecha}T00:00:00.000Z`).getUTCDay();
      const habil = porFecha.get(fecha) ?? (diaSemana !== 0 && diaSemana !== 6);
      if (habil) habiles += 1;
    }
    if (habiles < 5) {
      throw new BadRequestException(
        'No se pudo determinar el plazo hábil en el calendario institucional.',
      );
    }
    return fecha;
  }

  private async validarReferencias(
    dto: CreateCalculoTributarioDto,
  ): Promise<void> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: dto.transmision_id },
    });
    if (!transmision) {
      throw new BadRequestException('No existe la transmisión indicada.');
    }

    const alicuota = await this.alicuotaRepository.findOne({
      where: { id: dto.alicuota_id },
    });
    if (!alicuota) {
      throw new BadRequestException('No existe la alícuota indicada.');
    }

    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    if (transmision.subtipo_tramite_id !== dto.subtipo_tramite_id) {
      throw new BadRequestException(
        'El subtipo de trámite de la transmisión no coincide con el indicado.',
      );
    }

    if (alicuota.tipo_tramite_id !== subtipo.tipo_tramite_id) {
      throw new BadRequestException(
        'El tipo de trámite de la alícuota no coincide con el subtipo de la transmisión.',
      );
    }
  }

  async crear(
    dto: CreateCalculoTributarioDto,
    idUsuario: string,
  ): Promise<CalculoTributarioCreateResponse> {
    await this.validarReferencias(dto);

    // Versionado: marcar cálculos anteriores como no vigentes
    await this.desactivarCalculosVigentes(dto.transmision_id);

    const entidad = this.calculoRepository.create({
      ...dto,
      vigente: dto.vigente ?? true,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.calculoRepository.save(entidad);
      return {
        message: 'Cálculo tributario registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      this.logger.error(
        `Error al crear cálculo. Transmisión: ${dto.transmision_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryCalculoTributarioDto,
  ): Promise<PaginatedResponse<CalculoTributarioResponse>> {
    const {
      page = 1,
      limit = 10,
      transmision_id,
      alicuota_id,
      vigente,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof CalculoTributario> = {
      createdAt: 'createdAt',
      fecha_calculo: 'fecha_calculo',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'fecha_calculo';

    const filtros: FindOptionsWhere<CalculoTributario> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (transmision_id) {
      filtros.transmision_id = transmision_id;
    }

    if (alicuota_id) {
      filtros.alicuota_id = alicuota_id;
    }

    if (vigente !== undefined) {
      filtros.vigente = vigente;
    }

    try {
      const [entidades, total] = await this.calculoRepository.findAndCount({
        where: filtros,
        relations: {
          transmision: {
            tramite: {
              tipo_tramite: true,
              // ✅ CAMBIO: titular desde tramite.personas
              personas: {
                persona_natural: true,
                persona_juridica: true,
              },
            },
            subtipo_tramite: true,
          },
          alicuota: true,
          subtipo_tramite: true,
          usuario: true,
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: { [campoOrdenamiento]: sortOrder ?? 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      });

      const totalPages = Math.ceil(total / limit);

      return {
        items: entidades.map((e) => mapearRespuesta(e)),
        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      };
    } catch (error) {
      this.logger.error(
        `Error al listar cálculos. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<CalculoTributarioResponse> {
    const entidad = await this.calculoRepository.findOne({
      where: { id },
      relations: {
        transmision: {
          tramite: {
            tipo_tramite: true,
            // ✅ CAMBIO: titular desde tramite.personas
            personas: {
              persona_natural: true,
              persona_juridica: true,
            },
          },
          subtipo_tramite: true,
        },
        alicuota: true,
        subtipo_tramite: true,
        usuario: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el cálculo tributario solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateCalculoTributarioDto,
    idUsuario: string,
  ): Promise<CalculoTributarioMessageResponse> {
    const entidad = await this.calculoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el cálculo tributario solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un cálculo inactivo.',
      );
    }

    if (dto.vigente !== undefined) {
      if (dto.vigente === true && !entidad.vigente) {
        await this.desactivarCalculosVigentes(entidad.transmision_id);
      }
      entidad.vigente = dto.vigente;
    }

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.calculoRepository.save(entidad);
    return {
      message: 'Cálculo tributario actualizado correctamente.',
    };
  }

  private async desactivarCalculosVigentes(
    transmisionId: string,
  ): Promise<void> {
    const calculosVigentes = await this.calculoRepository.find({
      where: { transmision_id: transmisionId, vigente: true },
    });
    if (calculosVigentes.length === 0) return;

    for (const calculo of calculosVigentes) calculo.vigente = false;
    await this.calculoRepository.save(calculosVigentes);
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<CalculoTributarioMessageResponse> {
    const entidad = await this.calculoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el cálculo tributario solicitado.',
      );
    }

    const nuevoEstado = entidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    entidad.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      entidad.deletedAt = new Date();
      entidad._user_delete = idUsuario;
      entidad.usuario_eliminador = { id: idUsuario } as Usuario;
    } else {
      entidad.deletedAt = null;
      entidad._user_delete = null;
      entidad.usuario_eliminador = null;
    }

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.calculoRepository.save(entidad);

    return {
      message: `Cálculo tributario ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }

  /*
  Nombre del método: validarCalculoTrib
  Descripción: Verifica si existe un cálculo tributario con el UUID proporcionado.
               Devuelve true si existe (y no está dado de baja lógica), false en caso contrario.
  Parámetros:
    - id: string (UUID del cálculo)
  Respuestas posibles:
    - true: El cálculo existe y está ACTIVO.
    - false: El cálculo no existe o está INACTIVO/dado de baja.
  Fecha de creación: 2026-11-16
  Autor: Ronald
  */
  async validarCalculoTrib(id: string): Promise<boolean> {
    const existe = await this.calculoRepository.findOne({
      where: { id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    return !!existe;
  }

  async obtenerCalculoTributarioActivo(id: string): Promise<CalculoTributario> {
    const calculo = await this.calculoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe un cálculo tributario activo con ese identificador.',
      );
    }

    return calculo;
  }

  /**
   * Nombre del método: obtenerDatosFormularioDeclaracionPdf
   * Descripción: Obtiene los datos reales del Formulario 01 (inmuebles)
   *              aplicando las mismas reglas de titular, beneficiarios,
   *              sujetos y cálculo utilizadas por generarFormularioDeclaracion.
   * Parámetros:
   *   - transmisionId: UUID de la transmisión tributaria.
   * Respuestas:
   *   - Datos estructurados para completar la plantilla PDFME.
   * Fecha: 2026-12-10
   * Autor: Missael Apaza
   */

  async obtenerDatosFormularioDeclaracionPdf(transmisionId: string) {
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

    if (!transmision) {
      throw new NotFoundException('No se encontró la transmisión tributaria.');
    }

    if (transmision.tramite.estado_tramite !== 'FINALIZADO') {
      throw new BadRequestException(
        'El formulario estará disponible cuando el trámite esté FINALIZADO.',
      );
    }

    // ✅ Ahora acepta inmueble o mueble; solo exige que haya un bien.
    if (!transmision.inmueble && !transmision.mueble) {
      throw new BadRequestException(
        'Registre el bien transmitido antes de imprimir la declaración jurada.',
      );
    }

    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { alicuota: true, usuario: true },
      order: { fecha_calculo: 'DESC' },
    });

    if (!calculo) {
      throw new BadRequestException(
        'No se encontró la liquidación tributaria asociada al trámite.',
      );
    }

    const usuarioGenerador =
      calculo.usuario?.username ??
      (
        await this.usuarioRepository.findOne({
          where: { id: calculo.usuario_id },
        })
      )?.username ??
      '';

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
        estado_pago: 'PAGADO',
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { cuenta_bancaria: true },
      order: { fecha_confirmacion: 'DESC' },
    });

    if (!pago && !exencionValida) {
      throw new BadRequestException(
        'El formulario estará disponible cuando el pago figure como PAGADO o la exención jurídica esté registrada.',
      );
    }

    const sujetos = await this.sujetoRepository.find({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        persona_natural: true,
        persona_juridica: true,
      },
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

    const beneficiarios = sujetos.filter((sujeto) =>
      /ADQUI|CESIONARIO|RECEPTOR|BENEFICIARIO|COMPRADOR/i.test(sujeto.rol),
    );

    const nombreBeneficiarios = beneficiarios.length
      ? beneficiarios
          .map((sujeto) =>
            nombrePersona(sujeto.persona_natural, sujeto.persona_juridica),
          )
          .filter(Boolean)
          .join(' / ')
      : nombrePersona(personaNatural, personaJuridica);

    const documentoBeneficiarios = beneficiarios.length
      ? beneficiarios
          .map((sujeto) =>
            documentoPersona(sujeto.persona_natural, sujeto.persona_juridica),
          )
          .filter(Boolean)
          .join(' / ')
      : documentoPersona(personaNatural, personaJuridica);

    const beneficiarioNatural = beneficiarios.find(
      (sujeto) => sujeto.persona_natural,
    )?.persona_natural;

    const beneficiarioJuridico = beneficiarios.find(
      (sujeto) => sujeto.persona_juridica,
    )?.persona_juridica;

    const tipoContribuyente =
      (beneficiarioNatural ?? (!beneficiarios.length && personaNatural))
        ? 'PERSONA NATURAL / EMPRESA UNIPERSONAL'
        : 'PERSONA JURÍDICA';

    const domicilioBeneficiario =
      beneficiarioNatural?.domicilio ??
      beneficiarioJuridico?.domicilio ??
      personaNatural?.domicilio ??
      personaJuridica?.domicilio ??
      '';

    const telefonoBeneficiario =
      beneficiarioNatural?.telefono ??
      beneficiarioJuridico?.telefono ??
      personaNatural?.telefono ??
      personaJuridica?.telefono ??
      '';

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
      return grupo.slice(0, 6).map((sujeto) => ({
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

    // ✅ Campos comunes a ambos formularios
    const camposComunes: Record<string, string> = {
      fecha_liquidacion_dia: fechaLiquidacionPartes.dia,
      fecha_liquidacion_mes: fechaLiquidacionPartes.mes,
      fecha_liquidacion_anio: fechaLiquidacionPartes.anio,

      numero_tramite: transmision.tramite.nro_tramite ?? '',

      beneficiario_nombre: nombreBeneficiarios,
      beneficiario_domicilio: domicilioBeneficiario,
      beneficiario_ci_nit: documentoBeneficiarios,
      beneficiario_telefono: telefonoBeneficiario,

      check_sucesion: /SUCESION/i.test(tipoTransmision) ? 'X' : '',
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
      base_imponible_actualizada: dinero(
        parametro('base_actualizada', calculo.base_imponible),
      ),
      impuesto_determinado: dinero(calculo.tributo_omitido),
      exencion: dinero(calculo.exencion),
      pago_a_cuenta: dinero(calculo.pago_a_cuenta),
      tributo_omitido: dinero(calculo.tributo_omitido),
      otros_accesorios: dinero(calculo.exencion),
      intereses: dinero(calculo.intereses),
      multa: dinero(calculo.multa),
      total_deuda_tributaria: dinero(calculo.deuda_tributaria),
      total_pagar_bolivianos: dinero(calculo.total_pagar),

      transmisin_vivos: /ENTRE_VIVOS/i.test(tipoTransmision) ? 'X' : '',
      observaciones: transmision.observaciones ?? '',

      check_alicuota_20: alicuota > 10 ? 'X' : '',
      check_alicuota_10: alicuota > 1 && alicuota <= 10 ? 'X' : '',
      check_alicuota_1: alicuota <= 1 ? 'X' : '',

      Qr: '',
    };

    // ✅ Campos específicos de inmueble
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

    // ✅ Campos específicos de mueble (ajusta los nombres a los que espera tu Formulario02PdfService)
    const camposMueble: Record<string, string> = mueble
      ? {
          mueble_tipo: mueble.tipo_bien ?? '',
          mueble_descripcion: mueble.descripcion ?? '',
          mueble_marca: mueble.marca ?? '',
          mueble_modelo: mueble.modelo ?? '',
          mueble_placa: mueble.placa ?? '',
          mueble_matricula: mueble.matricula ?? '',
          mueble_numero_mueble: mueble.numero_mueble ?? '',
        }
      : {};

    return {
      esPersonaNatural: Boolean(
        beneficiarioNatural ?? (!beneficiarios.length && personaNatural),
      ),
      esPersonaJuridica: Boolean(
        beneficiarioJuridico ?? (!beneficiarios.length && personaJuridica),
      ),
      enajenantes: actores('ENAJENANTE'),
      adquirientes: actores('ADQUIRIENTE'),
      campos: {
        ...camposComunes,
        ...camposInmueble,
        ...camposMueble,
      },
    };
  }
  async generarFormularioDeclaracionPdf(
    transmisionId: string,
  ): Promise<Buffer> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: { inmueble: true, mueble: true },
    });

    if (!transmision) {
      throw new NotFoundException('No se encontró la transmisión tributaria.');
    }

    const esInmueble = Boolean(transmision.inmueble);

    if (!esInmueble && !transmision.mueble) {
      throw new BadRequestException(
        'Registre el bien transmitido antes de imprimir la declaración jurada.',
      );
    }

    const datos =
      await this.obtenerDatosFormularioDeclaracionPdf(transmisionId);

    if (esInmueble) {
      return this.formulario01PdfService.generarFormularioDeclaracionPdf(
        transmisionId,
        datos,
      );
    }

    return this.formulario02PdfService.generarFormularioDeclaracionPdf(
      transmisionId,
      datos,
    );
  }
  async obtenerDatosPdfProforma(
    transmisionId: string,
    idUsuario: string,
  ): Promise<DatosProformaPdf> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        tramite: {
          personas: { persona_natural: true, persona_juridica: true },
        },
        subtipo_tramite: true,
        inmueble: true,
        mueble: true,
      },
    });
    if (!transmision)
      throw new NotFoundException('No se encontró la liquidación tributaria.');

    const usuarioResponsable = await this.usuarioRepository.findOne({
      where: { id: idUsuario, estado: 'ACTIVO', deletedAt: IsNull() },
    });

    const responsable = usuarioResponsable
      ? [
          usuarioResponsable.nombres,
          usuarioResponsable.apellidoPaterno,
          usuarioResponsable.apellidoMaterno,
        ]
          .filter(Boolean)
          .join(' ')
      : '—';

    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { usuario: true },
      order: { fecha_calculo: 'DESC' },
    });
    if (!calculo)
      throw new BadRequestException(
        'Calcule la liquidación antes de generar la proforma.',
      );

    const titular =
      transmision.tramite.personas?.find(
        (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
      ) ?? null;

    const personaNatural = titular?.persona_natural ?? null;
    const personaJuridica = titular?.persona_juridica ?? null;

    const nombre = personaNatural
      ? [
          personaNatural.nombres,
          personaNatural.apellido_paterno,
          personaNatural.apellido_materno,
        ]
          .filter(Boolean)
          .join(' ')
      : (personaJuridica?.razon_social ?? '—');

    const documento = personaNatural
      ? `${personaNatural.tipo_documento} ${personaNatural.numero_documento}${personaNatural.complemento ? `-${personaNatural.complemento}` : ''} ${personaNatural.expedido ?? ''}`.trim()
      : `NIT ${personaJuridica?.nit ?? '—'}`;

    const domicilio =
      personaNatural?.domicilio ?? personaJuridica?.domicilio ?? '—';

    const bien = transmision.inmueble
      ? {
          area:
            transmision.inmueble.zona ?? transmision.inmueble.localidad ?? '—',
          tipo: transmision.inmueble.tipo_inmueble ?? 'Inmueble',
          direccion: transmision.inmueble.direccion ?? '—',
        }
      : transmision.mueble
        ? {
            area: '—',
            tipo: transmision.mueble.tipo_bien,
            direccion:
              [
                transmision.mueble.marca,
                transmision.mueble.modelo,
                transmision.mueble.placa,
              ]
                .filter(Boolean)
                .join(' · ') || transmision.mueble.descripcion,
          }
        : { area: '—', tipo: '—', direccion: '—' };

    const total = Number(calculo.total_pagar) || 0;
    const centavos = (Math.round(total * 100) % 100)
      .toString()
      .padStart(2, '0');
    const valorUfv = String(
      calculo.parametros_aplicados.ufv_valor_liquidacion ?? '—',
    );
    const titulo = /SUCES|HERENCIA|LEG[IÍ]TIMA/i.test(
      transmision.subtipo_tramite.nombre,
    )
      ? 'PROFORMA DE IMPUESTO DEPARTAMENTAL A LAS SUCESIONES GRATUITAS DE BIENES'
      : 'PROFORMA DE IMPUESTO DEPARTAMENTAL A LAS TRANSFERENCIAS';

    return {
      numero: transmision.tramite.nro_tramite,
      titulo,
      fechaLiquidacion: fechaFormatoBoliviano(
        transmision.fecha_liquidacion ?? calculo.fecha_calculo,
      ),
      fechaHecho: fechaFormatoBoliviano(transmision.fecha_hecho_generador),
      valorUfv,
      usuario: calculo.usuario?.username ?? '—',
      titular: { nombre, documento, domicilio },
      bien,
      totalPagar: total,
      totalEnLetras: numeroEnLetras(total),
      centavos,
      responsable,
    };
  }

  // 3. Agrega el método que genera el Buffer
  async generarPdfProforma(
    transmisionId: string,
    idUsuario: string,
  ): Promise<{ numero: string; buffer: Buffer }> {
    const datos = await this.obtenerDatosPdfProforma(transmisionId, idUsuario);
    const buffer = await this.proformaPdfBuilder.construir(datos);
    return { numero: datos.numero, buffer };
  }

  async obtenerDatosFormularioDeclaracion02Pdf(transmisionId: string) {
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
        mueble: true,
      },
    });

    if (!transmision) {
      throw new NotFoundException('No se encontró la transmisión tributaria.');
    }

    if (!transmision.mueble) {
      throw new BadRequestException(
        'El Formulario 02 solamente corresponde a transmisiones de bienes muebles.',
      );
    }

    const pago = await this.pagoRepository.findOne({
      where: {
        tramite_id: transmision.tramite_id,
        estado_pago: 'PAGADO',
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { cuenta_bancaria: true },
      order: { fecha_confirmacion: 'DESC' },
    });

    if (!pago) {
      throw new BadRequestException(
        'El formulario estará disponible cuando el pago figure como PAGADO.',
      );
    }

    const calculo = await this.calculoRepository.findOne({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: { alicuota: true },
      order: { fecha_calculo: 'DESC' },
    });

    if (!calculo) {
      throw new BadRequestException(
        'No se encontró la liquidación tributaria asociada al trámite pagado.',
      );
    }

    const sujetos = await this.sujetoRepository.find({
      where: {
        transmision_id: transmisionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        persona_natural: true,
        persona_juridica: true,
      },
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

    const beneficiarios = sujetos.filter((sujeto) =>
      /ADQUI|CESIONARIO|RECEPTOR|BENEFICIARIO|COMPRADOR/i.test(sujeto.rol),
    );

    const nombreBeneficiarios = beneficiarios.length
      ? beneficiarios
          .map((sujeto) =>
            nombrePersona(sujeto.persona_natural, sujeto.persona_juridica),
          )
          .filter(Boolean)
          .join(' / ')
      : nombrePersona(personaNatural, personaJuridica);

    const documentoBeneficiarios = beneficiarios.length
      ? beneficiarios
          .map((sujeto) =>
            documentoPersona(sujeto.persona_natural, sujeto.persona_juridica),
          )
          .filter(Boolean)
          .join(' / ')
      : documentoPersona(personaNatural, personaJuridica);

    const beneficiarioNatural = beneficiarios.find(
      (sujeto) => sujeto.persona_natural,
    )?.persona_natural;

    const beneficiarioJuridico = beneficiarios.find(
      (sujeto) => sujeto.persona_juridica,
    )?.persona_juridica;

    const tipoContribuyente =
      (beneficiarioNatural ?? (!beneficiarios.length && personaNatural))
        ? 'PERSONA NATURAL / EMPRESA UNIPERSONAL'
        : 'PERSONA JURÍDICA';

    const domicilioBeneficiario =
      beneficiarioNatural?.domicilio ??
      beneficiarioJuridico?.domicilio ??
      personaNatural?.domicilio ??
      personaJuridica?.domicilio ??
      '';

    const telefonoBeneficiario =
      beneficiarioNatural?.telefono ??
      beneficiarioJuridico?.telefono ??
      personaNatural?.telefono ??
      personaJuridica?.telefono ??
      '';

    const mueble = transmision.mueble;

    const fechaLiquidacion =
      transmision.fecha_liquidacion ?? calculo.fecha_calculo;

    const fechaHechoGenerador = transmision.fecha_hecho_generador;

    const partesFecha = (valor: string | Date | null | undefined) => {
      if (!valor) {
        return { dia: '', mes: '', anio: '' };
      }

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

      return grupo.slice(0, 6).map((sujeto) => ({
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

    return {
      esPersonaNatural: Boolean(
        beneficiarioNatural ?? (!beneficiarios.length && personaNatural),
      ),
      esPersonaJuridica: Boolean(
        beneficiarioJuridico ?? (!beneficiarios.length && personaJuridica),
      ),
      enajenantes: actores('ENAJENANTE'),
      adquirientes: actores('ADQUIRIENTE'),
      campos: {
        fecha_liquidacion_dia: fechaLiquidacionPartes.dia,
        fecha_liquidacion_mes: fechaLiquidacionPartes.mes,
        fecha_liquidacion_anio: fechaLiquidacionPartes.anio,
        numero_tramite: transmision.tramite.nro_tramite ?? '',

        beneficiario_nombre: nombreBeneficiarios,
        beneficiario_domicilio: domicilioBeneficiario,
        beneficiario_ci_nit: documentoBeneficiarios,
        beneficiario_telefono: telefonoBeneficiario,

        check_sucesion: /SUCESION/i.test(tipoTransmision) ? 'X' : '',
        check_persona_natural: tipoContribuyente.startsWith('PERSONA NATURAL')
          ? 'X'
          : '',
        check_persona_juridica:
          tipoContribuyente === 'PERSONA JURÍDICA' ? 'X' : '',

        // Bien mueble
        mueble_tipo: mueble.tipo_bien ?? '',
        mueble_descripcion: mueble.descripcion ?? '',
        mueble_marca: mueble.marca ?? '',
        mueble_modelo: mueble.modelo ?? '',
        mueble_placa: mueble.placa ?? '',
        mueble_matricula: mueble.matricula ?? '',
        mueble_numero_mueble: mueble.numero_mueble ?? '',

        pagos_a_cuenta_realizados_declaracion_jurada: dinero(
          calculo.pago_a_cuenta,
        ),
        liquidacion_deuda_tributaria: dinero(calculo.deuda_tributaria),

        base_imponible_declarada: dinero(transmision.base_imponible_dec),
        base_imponible_actualizada: dinero(
          parametro('base_actualizada', calculo.base_imponible),
        ),
        impuesto_determinado: dinero(calculo.tributo_omitido),
        exencion: dinero(calculo.exencion),
        pago_a_cuenta: dinero(calculo.pago_a_cuenta),
        tributo_omitido: dinero(calculo.tributo_omitido),
        otros_accesorios: dinero(calculo.exencion),
        intereses: dinero(calculo.intereses),
        multa: dinero(calculo.multa),
        total_deuda_tributaria: dinero(calculo.deuda_tributaria),
        total_pagar_bolivianos: dinero(calculo.total_pagar),

        transmisin_vivos: /ENTRE_VIVOS/i.test(tipoTransmision) ? 'X' : '',
        observaciones: transmision.observaciones ?? '',

        check_alicuota_20: alicuota > 10 ? 'X' : '',
        check_alicuota_10: alicuota > 1 && alicuota <= 10 ? 'X' : '',
        check_alicuota_1: alicuota <= 1 ? 'X' : '',

        Qr: '',
      },
    };
  }
}
