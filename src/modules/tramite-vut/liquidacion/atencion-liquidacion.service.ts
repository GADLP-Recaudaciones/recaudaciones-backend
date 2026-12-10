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
  ) {}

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
      where: { id: ingresoId, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: {
        // ✅ CAMBIO: el titular y representantes ahora cuelgan de
        // tramite.personas (tramite_persona), no de columnas en tramite.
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
      relations: { persona_natural: true, persona_juridica: true },
      order: { created_at: 'ASC' },
    });

    // ✅ CAMBIO: el solicitante se resuelve desde el titular registrado
    // en tramite_persona (titular = true, activo).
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
    const fecha = (valor: string) => {
      const [anio, mes, dia] = valor.slice(0, 10).split('-');
      return `${dia}/${mes}/${anio}`;
    };
    const moneda = (valor: string | number) =>
      new Intl.NumberFormat('es-BO', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(Number(valor) || 0);
    const representantesHtml = representantes.length
      ? `<section class="representantes"><h2>Representantes legales</h2><div class="representantes-grid">${representantes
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
              ? `${persona.tipo_documento} ${persona.numero_documento}${persona.complemento ? `-${persona.complemento}` : ''}${persona.expedido ? ` ${persona.expedido}` : ''}`
              : juridica?.nit
                ? `NIT ${juridica.nit}`
                : '';
            return `<article class="representante"><span class="representante-icono">${escapar(nombre).slice(0, 1)}</span><div><strong>${escapar(nombre)}</strong>${documento ? `<small>${escapar(documento)}</small>` : ''}</div></article>`;
          })
          .join('')}</div></section>`
      : '';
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
    *{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#172b3a;margin:0;padding:28px;background:#edf2f6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    main{max-width:900px;min-height:1050px;margin:0 auto;padding:38px 42px;background:#fff;border:1px solid #d5e0e8;box-shadow:0 10px 35px rgba(23,43,58,.09)}
    header{text-align:center;border-bottom:2px solid #16536d;padding:0 0 20px;margin-bottom:22px}
    .institucion{font-size:19px;font-weight:800;letter-spacing:.035em;color:#153b52;margin:0 0 7px}.dependencia{margin:3px;color:#526879;font-size:11px;letter-spacing:.08em}
    .titulo{margin:17px 0 0;font-size:21px;letter-spacing:.07em;color:#14536d}.subtitulo{margin:5px 0 0;color:#748594;font-size:10px;letter-spacing:.14em;text-transform:uppercase}
    .meta{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}.dato{padding:11px 13px;border:1px solid #d9e3e9;border-radius:5px;background:#fbfcfd;min-height:58px}.label{display:block;color:#647989;font-size:9px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;margin-bottom:6px}.valor{font-size:14px;font-weight:600;color:#193d53;overflow-wrap:anywhere}
    .representantes{margin:0 0 22px;padding:14px 16px;border:1px solid #d9e3e9;border-radius:5px;background:#fbfcfd}.representantes h2{margin:0 0 11px;color:#526879;font-size:10px;font-weight:700;letter-spacing:.09em;text-transform:uppercase}.representantes-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.representante{display:flex;align-items:center;gap:10px;min-width:0;padding:9px 11px;border:1px solid #e3eaf0;border-radius:4px;background:#fff}.representante-icono{width:29px;height:29px;flex:0 0 29px;display:grid;place-items:center;border-radius:50%;background:#e7f1f5;color:#16536d;font-size:12px;font-weight:800}.representante strong{display:block;color:#193d53;font-size:11px;overflow-wrap:anywhere}.representante small{display:block;margin-top:3px;color:#647989;font-size:10px}
    table{width:100%;border-collapse:separate;border-spacing:0;font-size:11px;border:1px solid #cfdae2;border-radius:5px;overflow:hidden}thead{display:table-header-group}th{background:#eaf1f5;color:#25475a;text-align:left;font-size:9px;font-weight:800;letter-spacing:.05em}th,td{padding:10px 9px;border-right:1px solid #d7e1e7;border-bottom:1px solid #d7e1e7;vertical-align:top}th:last-child,td:last-child{border-right:0}tbody tr:nth-child(even){background:#f8fafb}.numero{text-align:right;white-space:nowrap}tfoot td{border-bottom:0;background:#f0f5f7;font-weight:800;color:#183d53}.total-label{text-transform:uppercase;letter-spacing:.04em}.total-valor{font-size:13px;color:#0d6b72!important}
    .nota{display:flex;align-items:flex-start;gap:8px;padding:11px 13px;margin:16px 0 0;border-left:3px solid #4b899b;border-radius:3px;background:#f2f7f9;color:#526879;font-size:10px;line-height:1.5}.nota-icono{font-weight:800;color:#16536d}
    .firma{width:250px;margin:62px 0 0 auto;padding-top:9px;border-top:1px solid #637987;text-align:center;color:#526879;font-size:10px}.firma strong{display:block;margin-bottom:4px;color:#25475a;font-size:9px;text-transform:uppercase;letter-spacing:.06em}
    .acciones{max-width:900px;margin:12px auto;text-align:right}.acciones button{background:#16536d;color:#fff;border:0;border-radius:6px;padding:10px 18px;font-weight:700;cursor:pointer}.acciones button:hover{background:#103f54}
    @media print{@page{size:A4 portrait;margin:12mm}body{padding:0;background:#fff}main{max-width:none;min-height:0;border:0;padding:0;box-shadow:none}.acciones{display:none}.representantes,.dato,table,.nota,.firma{break-inside:avoid}thead{display:table-header-group}tr{break-inside:avoid}}
    @media(max-width:600px){body{padding:10px}main{min-height:0;padding:20px}.meta,.representantes-grid{grid-template-columns:1fr}.institucion{font-size:16px}.titulo{font-size:18px}table{font-size:9px}th,td{padding:7px 5px}.firma{margin-top:42px}}
  </style>
</head>
<body>
  <div class="acciones"><button type="button" onclick="window.print()">Imprimir liquidación</button></div>
  <main>
    <header>
      <p class="institucion">GOBIERNO AUTÓNOMO DEPARTAMENTAL DE LA PAZ</p>
      <p class="dependencia">DIRECCIÓN ESPECIAL DE FINANZAS</p>
      <p class="dependencia">VENTANILLA ÚNICA DE TRÁMITES</p>
      <h1 class="titulo">LIQUIDACIÓN DE ARANCELES</h1>
      <p class="subtitulo">Documento de liquidación</p>
    </header>
    <section class="meta">
      <div class="dato"><span class="label">N.º de liquidación</span><span class="valor">${numeroSeguro}</span></div>
      <div class="dato"><span class="label">Fecha de emisión</span><span class="valor">${escapar(fecha(liquidacion.fecha))}</span></div>
      <div class="dato"><span class="label">N.º de trámite</span><span class="valor">${escapar(ingreso.tramite.nro_tramite)}</span></div>
      <div class="dato"><span class="label">Solicitante</span><span class="valor">${escapar(solicitante)}</span></div>
    </section>
    ${representantesHtml}
    <table>
      <thead><tr><th>CÓDIGO DE ARANCEL</th><th>DESCRIPCIÓN DEL ARANCEL</th><th class="numero">CANTIDAD</th><th class="numero">VALOR UNITARIO</th><th class="numero">VALOR TOTAL</th></tr></thead>
      <tbody>${filas}</tbody>
      <tfoot><tr><td colspan="4" class="numero total-label">Total a pagar</td><td class="numero total-valor">Bs ${escapar(moneda(liquidacion.monto_total))}</td></tr></tfoot>
    </table>
    <p class="nota"><span class="nota-icono">i</span><span>Este documento corresponde a una liquidación de aranceles y no constituye comprobante de pago.</span></p>
    <div class="firma"><strong>Responsable de la atención</strong>Firma y sello del servidor público</div>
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
        const { permite_calculo: permiteCalculo } =
          await this.arancelCalculoService.tieneConfiguracion(arancel.id);
        const montoBase = concepto.monto_base ?? 0;
        let montoUnitario: number;
        if (permiteCalculo) {
          if (!Number.isFinite(montoBase) || montoBase < 0) {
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
        // precio_unitario y sub_total del cliente son solo valores de vista
        // previa: la tarifa puede cambiar mientras el formulario está abierto.
        // Siempre se persisten los importes recalculados con la configuración
        // vigente del backend para evitar guardar precios manipulados u obsoletos.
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
}
