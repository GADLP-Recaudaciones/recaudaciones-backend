import { impedirEdicionTransmisionPagada } from 'src/modules/pago/pago/util/editar-tras-pago.util';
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
import {
  fechaLaPaz,
  sumarDias,
  diferenciaDias,
  sumarAnios,
} from './util/formulario-fechas.util';
import {
  monto2,
  enteroExcel,
  interesCompuesto,
} from './util/formulario-dinero.util';
import { FormularioDeclaracionService } from './formulario/formulario-declaracion.service';
import { ProformaService } from './proforma/proforma.service';

const MAX_DIAS_ANTIGUEDAD_UFV = 7;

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
    private readonly formularioDeclaracionService: FormularioDeclaracionService,
    private readonly proformaService: ProformaService,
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
    try {
      const { rutaRelativa } =
        await this.formularioDeclaracionService.generarYGuardarPdfOficio(
          dto.transmision_id,
          true,
        );
      await this.transmisionRepository.update(dto.transmision_id, {
        archivo_pdf: rutaRelativa,
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo guardar el PDF borrador del formulario para la transmisión ${dto.transmision_id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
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
    const baseActualizadaDocumental = baseDocumental;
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
    const baseActualizada = baseActualizadaDocumental;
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
    await impedirEdicionTransmisionPagada(
      this.calculoRepository.manager,
      dto.transmision_id,
    );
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
    const registroPagoBloqueo = await this.calculoRepository.findOne({
      where: { id },
    });
    if (registroPagoBloqueo)
      await impedirEdicionTransmisionPagada(
        this.calculoRepository.manager,
        registroPagoBloqueo.transmision_id,
      );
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
    const registroPagoBloqueo = await this.calculoRepository.findOne({
      where: { id },
    });
    if (registroPagoBloqueo)
      await impedirEdicionTransmisionPagada(
        this.calculoRepository.manager,
        registroPagoBloqueo.transmision_id,
      );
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

  async generarDocumentoImpresion(transmisionId: string): Promise<string> {
    return this.proformaService.generarHtml(transmisionId);
  }

  async generarFormularioDeclaracion(
    transmisionId: string,
    esVerificacion = false,
  ): Promise<string> {
    return this.formularioDeclaracionService.generarHtml(
      transmisionId,
      esVerificacion,
    );
  }

  async obtenerDatosFormularioDeclaracionPdf(transmisionId: string) {
    return this.formularioDeclaracionService.obtenerDatosFormularioDeclaracionPdf(
      transmisionId,
    );
  }

  async generarFormularioDeclaracionPdf(
    transmisionId: string,
  ): Promise<Buffer> {
    return this.formularioDeclaracionService.leerPdfGuardado(transmisionId);
  }

  async generarFormularioDeclaracionPuntos(
    transmisionId: string,
  ): Promise<Buffer> {
    return this.formularioDeclaracionService.generarPdfPuntos(transmisionId);
  }

  async guardarFormularioDeclaracionPdf(
    transmisionId: string,
    idUsuario: string,
  ): Promise<Buffer> {
    return this.formularioDeclaracionService.asegurarPdfGuardado(
      transmisionId,
      idUsuario,
    );
  }

  async generarFormularioDeclaracionOficioPdf(
    transmisionId: string,
  ): Promise<{ numero: string; buffer: Buffer }> {
    return this.formularioDeclaracionService.generarPdfOficio(transmisionId);
  }

  async obtenerDatosPdfProforma(transmisionId: string, idUsuario: string) {
    return this.proformaService['obtenerDatos'](transmisionId, idUsuario);
  }

  async generarPdfProforma(
    transmisionId: string,
    idUsuario: string,
  ): Promise<{ numero: string; buffer: Buffer }> {
    return this.proformaService.generarPdf(transmisionId, idUsuario);
  }

  async obtenerDatosFormularioDeclaracion02Pdf(transmisionId: string) {
    return this.formularioDeclaracionService.obtenerDatosFormularioDeclaracionPdf(
      transmisionId,
    );
  }
}
