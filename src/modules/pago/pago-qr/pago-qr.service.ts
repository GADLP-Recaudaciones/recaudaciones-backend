import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { randomUUID, timingSafeEqual } from 'crypto';
import * as QRCode from 'qrcode';

import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Liquidacion as LiquidacionVut } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { GenerarPagoQrDto } from './dto/generar-pago-qr.dto';
import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';
import { marcarLiquidacionesPagadas, vincularPagoLiquidacionVut } from '../pago/util/pago-liquidacion-vut.util';

/**
 * Módulo: Pago QR (DEMO)
 * Archivo: pago-qr.service.ts
 *
 * Genera un pago QR simulado, auto-confirma a los 10 s (simula el webhook
 * del banco) y permite confirmación manual desde el celular.
 *
 * AISLADO: no modifica PagoService ni PagoController.
 * Para eliminar el modo QR:
 *   1. Borrar esta carpeta entera (pago-qr/).
 *   2. Quitar PagoQrModule del array imports de app.module.ts.
 *   3. pnpm remove qrcode @types/qrcode
 */
@Injectable()
export class PagoQrService {
  constructor(
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,

    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,

    @InjectRepository(LiquidacionVut)
    private readonly liquidacionVutRepository: Repository<LiquidacionVut>,

    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,

    @InjectRepository(CalculoTributario)
    private readonly calculoTributarioRepository: Repository<CalculoTributario>,
  ) {}

  private simulacionHabilitada(): boolean {
    // Si no está en el .env, por defecto lo dejamos activo
    return process.env.SIMULACION_PAGOS !== 'false'; 
  }

  private validarSecretoSimulacion(secreto: string | undefined): void {
    const esperado = process.env.SIMULACION_SECRET || 'secreto-qr-local-2026'; 
    if (!secreto) {
      throw new ForbiddenException('Falta el secreto de simulación.');
    }
    const a = Buffer.from(secreto);
    const b = Buffer.from(esperado);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new ForbiddenException('Secreto de simulación inválido.');
    }
  }

  private obtenerFechaActual(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  private generarReferenciaPago(): string {
    return `PAG-${randomUUID().toUpperCase()}`;
  }

  async generarQr(
    dto: GenerarPagoQrDto,
    usuarioId: string,
  ): Promise<{
    id: string;
    referencia_pago: string;
    url_qr: string;
    qr_data_url: string;
    expira_en: Date;
  }> {
    if (!this.simulacionHabilitada()) {
      throw new NotFoundException(
        'La simulación de pagos está deshabilitada.',
      );
    }

    const tramite = await this.tramiteRepository.findOne({
      where: { id: dto.tramite_id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite) {
      throw new NotFoundException('Trámite activo no encontrado.');
    }
    if (tramite.estado_tramite === 'FINALIZADO') {
      throw new BadRequestException(
        'El trámite está finalizado y no admite nuevos pagos.',
      );
    }
    if (Number(dto.monto) <= 0) {
      throw new BadRequestException(
        'El monto del pago debe ser mayor a cero.',
      );
    }

    // Al regenerar un QR, anulamos el QR pendiente anterior del mismo ingreso
    // para que no bloquee la generación del nuevo.
    if (dto.ingreso_tramite_id) {
      const ingresoPrevio = await this.pagoRepository.manager
        .getRepository(IngresoTramite)
        .findOne({
          where: {
            id: dto.ingreso_tramite_id,
            tramite_id: tramite.id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
      if (ingresoPrevio) {
        const pendientesPrevios = await this.pagoRepository.find({
          where: {
            tramite_id: tramite.id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
            estado_pago: 'PENDIENTE',
            origen_registro: 'QR_SIMULADO',
            created_at: MoreThanOrEqual(ingresoPrevio.created_at),
          },
        });
        for (const previo of pendientesPrevios) {
          previo.estado_pago = 'ANULADO';
          previo.motivo_rechazo = 'Reemplazado por un QR nuevo (DEMO).';
          previo.updated_at = new Date();
          await this.pagoRepository.save(previo);
          await this.liquidacionVutRepository.update(
            { pago_id: previo.id, estado_liquidacion: 'PENDIENTE' },
            { pago_id: null, user_update: usuarioId, updated_at: new Date() },
          );
        }
      }
    }

    if (!dto.ingreso_tramite_id) {
      // Flujo Tributaria: validar contra el cálculo tributario
      const transmision = await this.transmisionRepository.findOne({
        where: { tramite_id: tramite.id, estado: 'ACTIVO', deletedAt: IsNull() },
      });
      if (transmision) {
        const calculo = await this.calculoTributarioRepository.findOne({
          where: {
            transmision_id: transmision.id,
            estado: 'ACTIVO',
            vigente: true,
            deletedAt: IsNull(),
          },
          order: { fecha_calculo: 'DESC' },
        });
        if (!calculo) {
          throw new BadRequestException(
            'No se puede registrar el pago: el cálculo tributario no está vigente.',
          );
        }
        if (Number(dto.monto) > Number(calculo.total_pagar) + 0.001) {
          throw new BadRequestException(
            'El monto del pago no puede superar el total del cálculo tributario.',
          );
        }
      }
    }

    let liquidacionVutId: string | undefined;
    if (dto.ingreso_tramite_id) {
      const ingreso = await this.pagoRepository.manager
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
      const liquidacionVut = await this.liquidacionVutRepository.findOne({
        where: {
          ingreso_tramite_id: ingreso.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'DESC' },
      });
      if (!liquidacionVut) {
        throw new BadRequestException(
          'Primero genere la liquidación del ingreso VUT.',
        );
      }
      liquidacionVutId = liquidacionVut.id;
      if (Number(dto.monto) > Number(liquidacionVut.monto_total) + 0.001) {
        throw new BadRequestException(
          'El monto del pago no puede superar el total de esta liquidación VUT.',
        );
      }
      const pagoAbierto = await this.pagoRepository.findOne({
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
      const pagoPagado = await this.pagoRepository.findOne({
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

    const ahora = new Date();
    // Expira al final del día (23:59:59 hora Bolivia).
    const expiraEn = new Date(ahora);
    expiraEn.setHours(23, 59, 59, 999);

    const pago = this.pagoRepository.create({
      tramite_id: tramite.id,
      cuenta_bancaria_id: dto.cuenta_bancaria_id,
      monto: dto.monto,
      moneda: 'BOB',
      fecha: dto.fecha ?? this.obtenerFechaActual(),

      referencia_pago: this.generarReferenciaPago(),

      nro_comprobante: null,
      nro_transaccion: null,

      tipo_pago: 'QR',

      origen_registro: 'QR_SIMULADO',
      estado_pago: 'PENDIENTE',

      fecha_transaccion: null,
      fecha_confirmacion: null,

      nombre_pagador: null,
      documento_pagador: null,
      fecha_expiracion_qr: expiraEn,

      observacion: 'Pago QR generado en modo simulación (DEMO).',
      motivo_rechazo: null,
      observacion_verificacion: null,

      verificado_por_id: null,

      estado: 'ACTIVO',

      user_created: usuarioId,
      user_update: null,
      user_delete: null,
    });

    const guardado = await this.pagoRepository.manager.transaction(async (manager) => {
      const guardado = await manager.getRepository(Pago).save(pago);
      if (liquidacionVutId) await vincularPagoLiquidacionVut(manager, liquidacionVutId, guardado.id, usuarioId);
      return guardado;
    });

    tramite.estado_tramite = 'PAGO';
    tramite.user_update = usuarioId;
    tramite.updated_at = new Date();
    await this.tramiteRepository.save(tramite);

        // Si no está en el .env, apuntamos al localhost por defecto
    const base = (process.env.FRONTEND_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
    if (!base) {
      throw new BadRequestException(
        'Falta configurar FRONTEND_URL para generar el QR.',
      );
    }
    const urlQr = `${base}/simulacion/qr/${encodeURIComponent(guardado.referencia_pago)}`;
    const qrDataUrl = await QRCode.toDataURL(urlQr, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
    });

    return {
      id: guardado.id,
      referencia_pago: guardado.referencia_pago,
      url_qr: urlQr,
      qr_data_url: qrDataUrl,
      expira_en: expiraEn,
    };
  }

  async confirmarQr(
    referencia: string,
    secreto: string | undefined,
  ): Promise<Pago> {
    if (!this.simulacionHabilitada()) {
      throw new NotFoundException(
        'La simulación de pagos está deshabilitada.',
      );
    }
    this.validarSecretoSimulacion(secreto);

    const pago = await this.pagoRepository.findOne({
      where: {
        referencia_pago: referencia,
        deleted_at: IsNull(),
        estado: 'ACTIVO',
      },
    });
    if (!pago) {
      throw new NotFoundException('Pago QR no encontrado.');
    }
    if (pago.estado_pago === 'PAGADO') {
      throw new BadRequestException(
        'El pago ya fue confirmado anteriormente.',
      );
    }
    if (pago.estado_pago !== 'PENDIENTE') {
      throw new BadRequestException(
        'Solo se pueden confirmar pagos en estado PENDIENTE.',
      );
    }
    if (pago.fecha_expiracion_qr && pago.fecha_expiracion_qr < new Date()) {
      pago.estado_pago = 'EXPIRADO';
      pago.updated_at = new Date();
      await this.pagoRepository.save(pago);
      throw new BadRequestException('El QR expiró. Genere uno nuevo.');
    }

    const tramite = await this.tramiteRepository.findOne({
      where: {
        id: pago.tramite_id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
    });
    if (!tramite) {
      throw new NotFoundException(
        'Trámite asociado al pago no encontrado.',
      );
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
      'Confirmación simulada vía QR. No corresponde a una transacción bancaria real.',
    ]
      .filter(Boolean)
      .join(' ');
    pago.user_update = pago.user_created;
    pago.updated_at = ahora;

    await this.pagoRepository.manager.transaction(async (manager) => {
      await manager.getRepository(Pago).save(pago);
      await marcarLiquidacionesPagadas(manager, pago.id, pago.user_created);
    });

    tramite.estado_tramite = 'FINALIZACION';
    tramite.user_update = pago.user_created;
    tramite.updated_at = ahora;
    await this.tramiteRepository.save(tramite);

    return this.pagoRepository.findOneOrFail({
      where: { id: pago.id, deleted_at: IsNull() },
      relations: {
        tramite: {
          tipo_tramite: true,
          personas: { persona_natural: true, persona_juridica: true },
        },
        cuenta_bancaria: true,
      },
    });
  }
}
