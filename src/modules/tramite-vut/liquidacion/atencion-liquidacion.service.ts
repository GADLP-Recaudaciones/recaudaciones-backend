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
import { GenerarLiquidacionAtencionDto } from './dto/generar-liquidacion-atencion.dto';
import { ArancelCalculoService } from 'src/modules/arancel/arancel-calculo/arancel-calculo.service';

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
    private readonly dataSource: DataSource,
    private readonly arancelCalculoService: ArancelCalculoService,
  ) {}

  async listarConceptosVigentes() {
    const hoy = this.fechaLocal();
    const detalles = await this.arancelDetalleRepository
      .createQueryBuilder('detalle')
      .innerJoinAndSelect(
        'detalle.tarifas',
        'tarifa',
        `tarifa.estado = 'ACTIVO'
          AND tarifa._deleted_at IS NULL
          AND tarifa.vigente_desde <= :hoy
          AND (tarifa.vigente_hasta IS NULL OR tarifa.vigente_hasta >= :hoy)`,
        { hoy },
      )
      .leftJoinAndSelect('detalle.arancel_general', 'general')
      .where('detalle.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('detalle._deleted_at IS NULL')
      .orderBy('detalle.nro_arancel', 'ASC')
      .getMany();

    return detalles.map((detalle) => {
      if (detalle.tarifas.length !== 1) {
        throw new ConflictException(
          `El arancel ${detalle.nro_arancel} tiene más de una tarifa vigente.`,
        );
      }
      return {
        arancel_detalle_id: detalle.id,
        nro_arancel: detalle.nro_arancel,
        descripcion: detalle.descripcion,
        arancel_general: detalle.arancel_general?.descripcion ?? '',
        monto_variable: detalle.monto_variable,
        monto: detalle.tarifas[0].monto,
      };
    });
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
      where: { id: ingresoId, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: {
        tramite: { persona_natural: true, persona_juridica: true },
      },
    });
    if (!ingreso) {
      throw new NotFoundException(
        'No se encontró el expediente asociado a la liquidación.',
      );
    }

    const personaNatural = ingreso.tramite.persona_natural;
    const personaJuridica = ingreso.tramite.persona_juridica;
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
    const fecha = (valor: string) => {
      const [anio, mes, dia] = valor.slice(0, 10).split('-');
      return `${dia}/${mes}/${anio}`;
    };
    const moneda = (valor: string | number) =>
      new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(valor) || 0);
    const filas = liquidacion.detalles
      .map(
        (detalle) => `<tr>
          <td>${escapar(detalle.nro_arancel)}</td>
          <td>${escapar(detalle.descripcion)}</td>
          <td class="numero">${escapar(detalle.cantidad)}</td>
          <td class="numero">Bs ${escapar(moneda(detalle.precio_unitario))}</td>
          <td class="numero">Bs ${escapar(moneda(detalle.sub_total ?? 0))}</td>
        </tr>`,
      )
      .join('');
    const numeroSeguro = escapar(liquidacion.nro_liquidacion);
    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Liquidación ${numeroSeguro}</title>
  <style>
    *{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#172b3a;margin:0;padding:28px;background:#eef2f4}
    main{max-width:900px;margin:0 auto;padding:36px;background:#fff;border:1px solid #cbd6dc}
    header{text-align:center;border-bottom:2px solid #174f68;padding-bottom:18px;margin-bottom:22px}
    header h1{font-size:20px;margin:0 0 5px}header p{margin:3px;font-size:12px}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px}.meta div{padding:10px;border:1px solid #d5dee3}
    .label{display:block;color:#536a79;font-size:10px;text-transform:uppercase;margin-bottom:5px}
    table{width:100%;border-collapse:collapse;font-size:12px}th{background:#edf2f5;text-align:left}th,td{padding:10px 8px;border:1px solid #cbd6dc;vertical-align:top}.numero{text-align:right;white-space:nowrap}
    tfoot td{font-weight:bold}.nota{font-size:11px;margin-top:20px}.firma{width:260px;margin-top:80px;border-top:1px solid #333;padding-top:8px;text-align:center;font-size:11px}
    .acciones{max-width:900px;margin:12px auto;text-align:right}.acciones button{background:#174f68;color:#fff;border:0;border-radius:6px;padding:10px 18px;font-weight:bold;cursor:pointer}
    @media print{@page{size:A4 portrait;margin:14mm}body{padding:0;background:#fff}main{max-width:none;border:0;padding:0}.acciones{display:none}}
    @media(max-width:600px){body{padding:10px}main{padding:18px}.meta{grid-template-columns:1fr}table{font-size:10px}th,td{padding:6px 4px}}
  </style>
</head>
<body>
  <div class="acciones"><button type="button" onclick="window.print()">Imprimir liquidación</button></div>
  <main>
    <header>
      <h1>GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ</h1>
      <p>DIRECCIÓN ESPECIAL DE FINANZAS</p>
      <p>VENTANILLA ÚNICA DE TRÁMITES</p>
      <h1 style="margin-top:12px">LIQUIDACIÓN DE ARANCELES</h1>
    </header>
    <section class="meta">
      <div><span class="label">N.º de liquidación</span>${numeroSeguro}</div>
      <div><span class="label">Fecha</span>${escapar(fecha(liquidacion.fecha))}</div>
      <div><span class="label">N.º de expediente</span>${escapar(ingreso.tramite.nro_tramite)}</div>
      <div><span class="label">Solicitante</span>${escapar(solicitante)}</div>
    </section>
    <table>
      <thead><tr><th>CÓDIGO DE ARANCEL</th><th>DESCRIPCIÓN DEL ARANCEL</th><th class="numero">CANTIDAD</th><th class="numero">VALOR UNITARIO</th><th class="numero">VALOR TOTAL</th></tr></thead>
      <tbody>${filas}</tbody>
      <tfoot><tr><td colspan="4" class="numero">TOTAL A PAGAR</td><td class="numero">Bs ${escapar(moneda(liquidacion.monto_total))}</td></tr></tfoot>
    </table>
    <p class="nota">Este documento corresponde a una liquidación de aranceles y no constituye comprobante de pago.</p>
    <div class="firma">Firma y sello del servidor público</div>
  </main>
</body>
</html>`;

    return { numero: liquidacion.nro_liquidacion, html };
  }

  async generar(
    ingresoId: string,
    dto: GenerarLiquidacionAtencionDto,
    userId: string,
  ) {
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
        const { permite_calculo: permiteCalculo } =
          await this.arancelCalculoService.tieneConfiguracion(arancel.id);
        const montoBase = concepto.monto_base ?? 0;
        let montoUnitario: number;
        if (permiteCalculo) {
          if (
            !Number.isFinite(montoBase) ||
            montoBase < 0
          ) {
            throw new BadRequestException(
              `Ingrese el monto base para calcular ${arancel.nro_arancel}.`,
            );
          }
          const calculo = await this.arancelCalculoService.calcular(
            arancel.id,
            montoBase,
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
        if (
          concepto.precio_unitario !== undefined &&
          Math.round(concepto.precio_unitario * 100) !== precioCentavos
        ) {
          throw new BadRequestException(
            `El precio unitario de ${arancel.nro_arancel} cambió. Actualice la liquidación y vuelva a intentarlo.`,
          );
        }
        if (
          concepto.sub_total !== undefined &&
          Math.round(concepto.sub_total * 100) !== subtotalCentavos
        ) {
          throw new BadRequestException(
            `El subtotal de ${arancel.nro_arancel} no coincide con la cantidad y el precio unitario.`,
          );
        }
        return {
          arancel,
          cantidad: concepto.cantidad,
          montoBase,
          precioCentavos,
          subtotalCentavos,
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
          const detalle = existentes.find(
            (item) => item.arancel_detalle_id === concepto.arancel.id,
          ) ?? detalleRepo.create({
            liquidacion_id: yaGenerada.id,
            arancel_detalle_id: concepto.arancel.id,
            created_at: ahora,
            user_created: userId,
          });
          detalle.arancel_detalle = concepto.arancel;
          detalle.cantidad = concepto.cantidad;
          detalle.monto_base = (Math.round(concepto.montoBase * 100) / 100).toFixed(2);
          detalle.precio_unitario = (concepto.precioCentavos / 100).toFixed(2);
          detalle.sub_total = (concepto.subtotalCentavos / 100).toFixed(2);
          detalle.estado = 'ACTIVO';
          detalle.deleted_at = null;
          detalle.user_delete = null;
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
        await manager.getRepository(Tramite).update(ingreso.tramite_id, {
          estado_tramite: 'PAGO',
          user_update: userId,
          updated_at: ahora,
        });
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
            codigo_certificado: null,
            codigo_resolucion: null,
            rango_vendidos: null,
            observacion: null,
            estado: 'ACTIVO',
            created_at: ahora,
            updated_at: null,
            deleted_at: null,
            user_created: userId,
            user_update: null,
            user_delete: null,
          }),
        ),
      );
      await manager.getRepository(Tramite).update(ingreso.tramite_id, {
        estado_tramite: 'PAGO',
        user_update: userId,
        updated_at: ahora,
      });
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
      })),
    };
  }
}
