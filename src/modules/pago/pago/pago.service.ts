import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { randomUUID } from 'crypto';

import { Pago } from './entities/pago.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { CreatePagoDto } from './dto/create-pago.dto';
import { UpdatePagoDto } from './dto/update-pago.dto';
import { VerificarPagoDto } from './dto/verificar-pago.dto';
import { QueryPagoDto } from './dto/query-pago.dto';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';
import { Liquidacion as LiquidacionVut } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { FormularioDeclaracionService } from 'src/modules/tributaria/calculo-tributario/formulario/formulario-declaracion.service';
import { marcarLiquidacionesPagadas, vincularPagoLiquidacionVut } from './util/pago-liquidacion-vut.util';

@Injectable()
export class PagoService {
  private readonly logger = new Logger(PagoService.name);
  constructor(
    private readonly formularioTributario: FormularioDeclaracionService,
    @InjectRepository(Pago)
    private readonly repository: Repository<Pago>,

    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,

    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,

    @InjectRepository(CalculoTributario)
    private readonly calculoTributarioRepository: Repository<CalculoTributario>,

    @InjectRepository(LiquidacionVut)
    private readonly liquidacionVutRepository: Repository<LiquidacionVut>,
  ) {}

  private async guardarFormularioTributario(tramiteId: string, usuarioId: string) {
    try {
      const transmision = await this.transmisionRepository.findOne({
        where: { tramite_id: tramiteId, estado: 'ACTIVO', deletedAt: IsNull() },
      });
      if (!transmision) return;
      await this.formularioTributario.asegurarPdfGuardado(transmision.id, usuarioId);
    } catch (error) {
      // El pago ya fue confirmado. El PDF se puede volver a generar desde transmisiones.
      this.logger.error('No se pudo guardar el formulario tributario del pago confirmado.',
        error instanceof Error ? error.stack : String(error));
    }
  }

  /*
   * Obtener fecha actual de Bolivia.
   */
  private obtenerFechaActual(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  /*
   * Generar referencia única del pago.
   */
  private generarReferenciaPago(): string {
    return `PAG-${randomUUID().toUpperCase()}`;
  }

  /*
   * Validar que el trámite esté activo.
   */
  private async obtenerTramiteActivo(tramiteId: string): Promise<Tramite> {
    const tramite = await this.tramiteRepository.findOne({
      where: {
        id: tramiteId,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
    });

    if (!tramite) {
      throw new NotFoundException('Trámite activo no encontrado.');
    }

    return tramite;
  }

  /*
   * Validar el monto contra la liquidación tributaria vigente.
   */
  private async validarMonto(tramiteId: string, monto: string): Promise<void> {
    const transmision = await this.transmisionRepository.findOne({
      where: {
        tramite_id: tramiteId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!transmision) {
      return;
    }

    const calculo = await this.calculoTributarioRepository.findOne({
      where: {
        transmision_id: transmision.id,
        estado: 'ACTIVO',
        vigente: true,
        deletedAt: IsNull(),
      },
      order: {
        fecha_calculo: 'DESC',
      },
    });

    if (!calculo) {
      throw new BadRequestException(
        'No se puede registrar el pago: la liquidación está pendiente de recargos o aún no fue calculada.',
      );
    }

    if (Number(monto) > Number(calculo.total_pagar) + 0.001) {
      throw new BadRequestException(
        'El monto del pago no puede superar el total vigente de la liquidación.',
      );
    }
  }

  /*
   * REGISTRAR PAGO
   */
  async crear(dto: CreatePagoDto, usuarioId: string): Promise<Pago> {
    const tramite = await this.obtenerTramiteActivo(dto.tramite_id);
    if (tramite.estado_tramite === 'FINALIZADO') {
      throw new BadRequestException(
        'El trámite está finalizado y no admite nuevos pagos.',
      );
    }

    if (Number(dto.monto) <= 0) {
      throw new BadRequestException('El monto del pago debe ser mayor a cero.');
    }

    await this.validarMonto(tramite.id, dto.monto);

    let liquidacionVut: LiquidacionVut | null = null;
    if (dto.ingreso_tramite_id) {
      const ingreso = await this.repository.manager
        .getRepository(IngresoTramite)
        .findOne({
          where: {
            id: dto.ingreso_tramite_id,
            tramite_id: tramite.id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
      if (!ingreso) {
        throw new BadRequestException(
          'El ingreso VUT seleccionado no corresponde a este trámite.',
        );
      }
      liquidacionVut = await this.liquidacionVutRepository.findOne({
        where: {
          ingreso_tramite_id: ingreso.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'DESC' },
      });
      if (!liquidacionVut)
        throw new BadRequestException(
          'Primero genere la liquidación del ingreso VUT.',
        );
      if (Number(dto.monto) > Number(liquidacionVut.monto_total) + 0.001) {
        throw new BadRequestException(
          'El monto del pago no puede superar el total de esta liquidación VUT.',
        );
      }
      const pagoAbierto = await this.repository.findOne({
        where: {
          tramite_id: tramite.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
          estado_pago: 'PENDIENTE',
          created_at: MoreThanOrEqual(ingreso.created_at),
        },
      });
      if (pagoAbierto) {
        throw new BadRequestException(
          'Esta liquidación ya tiene un pago pendiente de verificación.',
        );
      }
      const pagoPagado = await this.repository.findOne({
        where: {
          tramite_id: tramite.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
          estado_pago: 'PAGADO',
          created_at: MoreThanOrEqual(ingreso.created_at),
        },
      });
      if (pagoPagado) {
        throw new BadRequestException(
          'Esta liquidación VUT ya tiene un pago confirmado.',
        );
      }
    }

    const pago = this.repository.create({
      tramite_id: tramite.id,
      cuenta_bancaria_id: dto.cuenta_bancaria_id,
      monto: dto.monto,
      moneda: 'BOB',
      fecha: dto.fecha ?? this.obtenerFechaActual(),

      referencia_pago: this.generarReferenciaPago(),

      nro_comprobante: dto.nro_comprobante ?? null,
      nro_transaccion: dto.nro_transaccion ?? null,

      tipo_pago: dto.tipo_pago,

      origen_registro: 'MANUAL',
      estado_pago: 'PENDIENTE',

      fecha_transaccion: null,
      fecha_confirmacion: null,

      nombre_pagador: null,
      documento_pagador: null,
      fecha_expiracion_qr: null,

      observacion: dto.observacion ?? null,
      motivo_rechazo: null,
      observacion_verificacion: null,

      verificado_por_id: null,

      estado: 'ACTIVO',

      user_created: usuarioId,
      user_update: null,
      user_delete: null,
    });

    const guardado = await this.repository.manager.transaction(async (manager) => {
      const guardado = await manager.getRepository(Pago).save(pago);
      if (liquidacionVut) await vincularPagoLiquidacionVut(manager, liquidacionVut.id, guardado.id, usuarioId);
      tramite.estado_tramite = 'PAGO';
      tramite.user_update = usuarioId;
      tramite.updated_at = new Date();
      await manager.getRepository(Tramite).save(tramite);
      return guardado;
    });

    return this.buscarPorId(guardado.id);
  }

  /*
   * LISTAR PAGOSF
   */
  async listar(query: QueryPagoDto): Promise<PaginatedResponse<Pago>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const builder = this.repository
      .createQueryBuilder('pago')
      .leftJoinAndSelect('pago.tramite', 'tramite')
      .leftJoinAndSelect('pago.cuenta_bancaria', 'cuenta_bancaria')
      .leftJoinAndSelect('tramite.tipo_tramite', 'tipo_tramite')
      .leftJoinAndSelect('pago.user_created_relacion', 'usuario_creador')
      .leftJoinAndSelect('pago.user_update_relacion', 'usuario_actualizador')
      .leftJoinAndSelect('pago.verificado_por', 'usuario_verificador')
      .where('pago._deleted_at IS NULL');

    if (query.tramite_id) {
      builder.andWhere('pago.tramite_id = :tramiteId', {
        tramiteId: query.tramite_id,
      });
    }

    if (query.ingreso_tramite_id) {
      const ingreso = await this.repository.manager
        .getRepository(IngresoTramite)
        .findOne({
          where: {
            id: query.ingreso_tramite_id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
      if (!ingreso) throw new NotFoundException('Ingreso VUT no encontrado.');
      if (query.tramite_id && ingreso.tramite_id !== query.tramite_id) {
        throw new BadRequestException(
          'El ingreso VUT no pertenece al trámite solicitado.',
        );
      }
      builder.andWhere('pago._created_at >= :desdeIngresoVut', {
        desdeIngresoVut: ingreso.created_at,
      });
      const siguienteIngreso = await this.repository.manager
        .getRepository(IngresoTramite)
        .findOne({
          where: {
            tramite_id: ingreso.tramite_id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
            created_at: MoreThan(ingreso.created_at),
          },
          order: { created_at: 'ASC' },
        });
      if (siguienteIngreso) {
        builder.andWhere('pago._created_at < :hastaSiguienteIngresoVut', {
          hastaSiguienteIngresoVut: siguienteIngreso.created_at,
        });
      }
    }

    // Filtrar por estado financiero del pago.
    if (query.status && query.status !== 'TODOS') {
      builder.andWhere('pago.estado_pago = :estadoPago', {
        estadoPago: query.status,
      });
    }

    if (query.startDate) {
      builder.andWhere('pago.fecha >= :desde', {
        desde: query.startDate,
      });
    }

    if (query.endDate) {
      builder.andWhere('pago.fecha <= :hasta', {
        hasta: query.endDate,
      });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;

      builder.andWhere(
        `(
          pago.nro_comprobante ILIKE :term
          OR pago.nro_transaccion ILIKE :term
          OR pago.referencia_pago ILIKE :term
          OR pago.nombre_pagador ILIKE :term
          OR tramite.nro_tramite ILIKE :term
        )`,
        { term },
      );
    }

    const [items, total] = await builder
      .orderBy('pago.fecha', 'DESC')
      .addOrderBy('pago.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  /*
   * BUSCAR PAGO POR ID
   */
  async buscarPorId(id: string): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: {
        id,
        deleted_at: IsNull(),
      },
      relations: {
        tramite: {
          tipo_tramite: true,
          // ✅ CAMBIO: Tramite ya no tiene persona_natural/persona_juridica.
          // El titular se resuelve desde la relación personas (tramite_persona).
          personas: {
            persona_natural: true,
            persona_juridica: true,
          },
        },
        cuenta_bancaria: true,
        verificado_por: true,
        user_created_relacion: true,
        user_update_relacion: true,
        user_delete_relacion: true,
      },
    });

    if (!pago) {
      throw new NotFoundException('Pago no encontrado.');
    }

    return pago;
  }

  /*
   * ACTUALIZAR PAGO
   */
  async actualizar(
    id: string,
    dto: UpdatePagoDto,
    usuarioId: string,
  ): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: { id, deleted_at: IsNull() },
    });

    if (!pago) {
      throw new NotFoundException('Pago no encontrado.');
    }

    if (pago.estado_pago === 'PAGADO') {
      throw new BadRequestException('Un pago confirmado no puede modificarse.');
    }

    // Evitar sobrescribir propiedades con valores undefined.
    const datosActualizacion = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );

    Object.assign(pago, datosActualizacion, {
      user_update: usuarioId,
      updated_at: new Date(),
    });

    await this.repository.save(pago);

    return this.buscarPorId(id);
  }
  /*
   * VERIFICAR PAGO MANUALMENTE
   */
  async verificar(
    id: string,
    dto: VerificarPagoDto,
    usuarioId: string,
  ): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: {
        id,
        deleted_at: IsNull(),
      },
    });

    if (!pago) {
      throw new NotFoundException('Pago no encontrado.');
    }

    if (
      !['PENDIENTE', 'EN_VERIFICACION', 'OBSERVADO'].includes(pago.estado_pago)
    ) {
      throw new BadRequestException(
        'Este pago ya fue procesado y no puede volver a verificarse.',
      );
    }

    const observacion = dto.observacion_verificacion?.trim() || null;

    pago.estado_pago = dto.estado_pago === 'CONFIRMADO' ? 'PAGADO' : dto.estado_pago;
    pago.observacion_verificacion = observacion;

    pago.verificado_por_id = usuarioId;
    pago.user_update = usuarioId;
    pago.updated_at = new Date();

    if (dto.estado_pago === 'CONFIRMADO') {
      pago.fecha_confirmacion = new Date();
      pago.motivo_rechazo = null;
    }

    if (dto.estado_pago === 'RECHAZADO') {
      pago.fecha_confirmacion = null;
      pago.motivo_rechazo = observacion;
    }

    if (dto.estado_pago === 'OBSERVADO') {
      pago.fecha_confirmacion = null;
      pago.motivo_rechazo = null;
    }

    await this.repository.manager.transaction(async (manager) => {
      await manager.getRepository(Pago).save(pago);
      if (pago.estado_pago === 'PAGADO') await marcarLiquidacionesPagadas(manager, pago.id, usuarioId);
      if (pago.estado_pago === 'RECHAZADO') {
        await manager.getRepository(LiquidacionVut).update(
          { pago_id: pago.id, estado_liquidacion: 'PENDIENTE' },
          { pago_id: null, user_update: usuarioId, updated_at: new Date() },
        );
      }
    });

    // Si el pago fue confirmado, finalizar el trámite.
    if (dto.estado_pago === 'CONFIRMADO') {
      const tramite = await this.tramiteRepository.findOne({
        where: {
          id: pago.tramite_id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
      });

      if (!tramite) {
        throw new NotFoundException('Trámite asociado al pago no encontrado.');
      }

      tramite.estado_tramite = 'FINALIZACION';
      tramite.user_update = usuarioId;
      tramite.updated_at = new Date();

      await this.tramiteRepository.save(tramite);
    }

    return this.buscarPorId(id);
  }

  /*
   * CAMBIAR ESTADO ADMINISTRATIVO
   * ACTIVO / INACTIVO
   */
  async cambiarEstado(id: string, usuarioId: string): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: {
        id,
        deleted_at: IsNull(),
      },
    });

    if (!pago) {
      throw new NotFoundException('Pago no encontrado.');
    }

    if (pago.estado_pago === 'PAGADO') {
      throw new BadRequestException('Un pago confirmado no puede cambiar de estado.');
    }

    pago.estado = pago.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    pago.user_update = usuarioId;
    pago.updated_at = new Date();

    await this.repository.save(pago);

    return this.buscarPorId(id);
  }

  async simularConfirmacionBancoUnion(
    id: string,
    usuarioId: string,
  ): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: {
        id,
        deleted_at: IsNull(),
      },
    });

    if (!pago) {
      throw new NotFoundException('Pago no encontrado.');
    }

    if (pago.estado_pago === 'PAGADO') {
      throw new BadRequestException('El pago ya fue confirmado anteriormente.');
    }

    if (pago.estado_pago !== 'PENDIENTE') {
      throw new BadRequestException('Solo se pueden simular pagos pendientes.');
    }

    const tramite = await this.tramiteRepository.findOne({
      where: {
        id: pago.tramite_id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
    });

    if (!tramite) {
      throw new NotFoundException('Trámite asociado al pago no encontrado.');
    }

    const ahora = new Date();

    const fecha = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(ahora);

    const identificador = pago.id.replace(/-/g, '').slice(0, 10).toUpperCase();

    const fechaCompacta = fecha.replace(/-/g, '');

    pago.estado_pago = 'PAGADO';
    pago.fecha = fecha;
    pago.fecha_transaccion = ahora;
    pago.fecha_confirmacion = ahora;

    pago.nro_comprobante = `DEMO-BU-${fechaCompacta}-${identificador}`;
    pago.nro_transaccion = `SIM-BU-${identificador}`;

    pago.observacion = [
      pago.observacion?.trim(),
      'Confirmación simulada de Banco Unión. No corresponde a una transacción bancaria real.',
    ]
      .filter(Boolean)
      .join(' ');

    pago.user_update = usuarioId;
    pago.updated_at = ahora;

    await this.repository.manager.transaction(async (manager) => {
      await manager.getRepository(Pago).save(pago);
      await marcarLiquidacionesPagadas(manager, pago.id, usuarioId);
    });

    tramite.estado_tramite = 'FINALIZACION';
    tramite.user_update = usuarioId;
    tramite.updated_at = ahora;

    await this.tramiteRepository.save(tramite);

    return this.buscarPorId(id);
  }
  /*
   * OBTENER PAGOS POR TRÁMITE
   */
  async obtenerPagosPorTramite(tramiteId: string): Promise<Pago[]> {
    const tramite = await this.tramiteRepository.findOne({
      where: {
        id: tramiteId,
        deleted_at: IsNull(),
      },
    });

    if (!tramite) {
      throw new NotFoundException('Trámite no encontrado.');
    }

    return this.repository.find({
      where: {
        tramite_id: tramiteId,
        deleted_at: IsNull(),
      },
      relations: {
        cuenta_bancaria: true,
        verificado_por: true,
      },
      order: {
        created_at: 'DESC',
      },
    });
  }

  /*
   * OBTENER HISTORIAL DE PAGOS POR TRÁMITE
   */
  async obtenerHistorialPagos(tramiteId: string, page = 1, limit = 10) {
    const tramite = await this.tramiteRepository.findOne({
      where: {
        id: tramiteId,
        deleted_at: IsNull(),
      },
    });

    if (!tramite) {
      throw new NotFoundException('Trámite no encontrado.');
    }

    page = Math.max(1, Number(page) || 1);
    limit = Math.min(100, Math.max(1, Number(limit) || 10));

    const [items, total] = await this.repository.findAndCount({
      where: {
        tramite_id: tramiteId,
        deleted_at: IsNull(),
      },
      relations: {
        cuenta_bancaria: true,
        verificado_por: true,
      },
      order: {
        created_at: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      tramite_id: tramiteId,
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
}
