import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  DataSource,
  EntityManager,
  FindOptionsWhere,
  ILike,
  IsNull,
  Repository,
} from 'typeorm';

import { Liquidacion } from './entities/liquidacion.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { CreateLiquidacionDto } from './dto/create-liquidacion.dto';
import { impedirEdicionIngresoPagado, impedirEdicionSiPagado } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { LiquidacionDetalleService } from '../liquidicacion-detalle/liquidicacion-detalle.service';
import { QueryLiquidacionDetalleDto } from '../liquidicacion-detalle/dto/query-liquidacion-detalle.dto';
import { DetalleLiquidacionPreparado } from '../liquidicacion-detalle/interface/liquidacion-detalle-response.interface';
import { ArancelDetalleService } from 'src/modules/arancel/arancel-detalle/arancel-detalle.service';
import { ArancelTarifaService as TarifaService } from 'src/modules/arancel/arancel-tarifa/arancel-tarifa.service';
import {
  convertirACentavos,
  convertirAImporte,
} from '../cotizacion/util/conversiones-cotizacion.util';

@Injectable()
export class LiquidacionService {
  private readonly logger = new Logger(LiquidacionService.name);

  constructor(
    @InjectRepository(Liquidacion)
    private readonly liquidacionRepository: Repository<Liquidacion>,

    private readonly dataSource: DataSource,

    private readonly detalleService: LiquidacionDetalleService,

    private readonly arancelDetalleService: ArancelDetalleService,

    private readonly tarifaService: TarifaService,
  ) {}

  /**
   * Generar número correlativo de liquidación.
   * Se utiliza pg_advisory_xact_lock únicamente
   * para garantizar la concurrencia del correlativo.
   */
  private async generarNumero(
    manager: EntityManager,
    gestion: number,
  ): Promise<string> {
    // Bloqueo independiente al generador de números de trámite.
    await manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
      73522,
      gestion,
    ]);

    const repositorio = manager.getRepository(Liquidacion);

    const ultimaLiquidacion = await repositorio
      .createQueryBuilder('liquidacion')
      .where('liquidacion.nro_liquidacion LIKE :prefijo', {
        prefijo: `${gestion}-%`,
      })
      .orderBy('liquidacion.nro_liquidacion', 'DESC')
      .getOne();

    let correlativo = 1;

    if (ultimaLiquidacion) {
      const partes = ultimaLiquidacion.nro_liquidacion.split('-');
      const ultimoNumero = Number(partes[1]);

      if (Number.isInteger(ultimoNumero) && ultimoNumero > 0) {
        correlativo = ultimoNumero + 1;
      }
    }

    return `${gestion}-${String(correlativo).padStart(6, '0')}`;
  }

  /**
   * Crear liquidación.
   */

  async crear(
    dto: CreateLiquidacionDto,
    idUsuario: string,
  ): Promise<{ message: string; data: Liquidacion }> {
    if (!dto.detalles?.length) {
      throw new BadRequestException(
        'La liquidación debe contener al menos un detalle.',
      );
    }

    const ahora = new Date();
    const fechaAplicacion = this.detalleService.obtenerFechaTarifa(ahora);

    const detallesPreparados: DetalleLiquidacionPreparado[] = [];
    let montoTotalCentavos = 0;

    for (const detalleDto of dto.detalles) {
      if (!Number.isInteger(detalleDto.cantidad) || detalleDto.cantidad <= 0) {
        throw new BadRequestException(
          'La cantidad debe ser un número entero mayor a cero.',
        );
      }

      const arancel =
        await this.arancelDetalleService.obtenerArancelDetalleActivo(
          detalleDto.arancel_det_id,
        );

      const tarifa = await this.tarifaService.obtenerTarifaVigente(
        arancel.id,
        fechaAplicacion,
      );

      const precio = Number(tarifa.monto);

      if (!Number.isFinite(precio) || precio < 0) {
        throw new BadRequestException('La tarifa contiene un monto inválido.');
      }

      const precioCentavos = convertirACentavos(precio);
      const subtotalCentavos = precioCentavos * detalleDto.cantidad;

      if (!Number.isSafeInteger(subtotalCentavos)) {
        throw new BadRequestException(
          'El subtotal supera el rango numérico permitido.',
        );
      }

      montoTotalCentavos += subtotalCentavos;

      if (!Number.isSafeInteger(montoTotalCentavos)) {
        throw new BadRequestException(
          'El monto total supera el rango numérico permitido.',
        );
      }

      detallesPreparados.push({
        arancel_det_id: arancel.id,
        tarifa_id: tarifa.id,
        cantidad: detalleDto.cantidad,
        precio_unitario: convertirAImporte(precioCentavos),
        subtotal: convertirAImporte(subtotalCentavos),
        nro_extracto: detalleDto.nro_extracto ?? null,
        codigo_certificado: detalleDto.codigo_certificado ?? null,
        codigo_resolucion: detalleDto.codigo_resolucion ?? null,
        rango_vendidos: detalleDto.rango_vendidos ?? null,
        descripcion_aplicada: arancel.descripcion,
      });
    }

    const montoTotal = convertirAImporte(montoTotalCentavos);

    try {
      const liquidacion = await this.dataSource.transaction(
        'SERIALIZABLE',
        async (manager) => {
          const tramiteRepository = manager.getRepository(Tramite);

          const tramite = await tramiteRepository.findOne({
            where: {
              id: dto.tramites_id,
              estado: 'ACTIVO',
              deletedAt: IsNull(),
            },
          });

          if (!tramite) {
            throw new NotFoundException(
              'No existe un trámite activo con ese ID.',
            );
          }

          await impedirEdicionSiPagado(manager, tramite.id);

          const nroLiquidacion = await this.generarNumero(
            manager,
            ahora.getFullYear(),
          );

          const repository = manager.getRepository(Liquidacion);

          const nuevaLiquidacion = repository.create({
            tramites_id: tramite.id,
            usuarios_id: dto.usuarios_id,
            usuarios_created_id: idUsuario,
            usuarios_update_id: null,
            usuarios_delete_id: null,
            nro_liquidacion: nroLiquidacion,
            fecha_liquidacion: ahora,
            monto_total: montoTotal,
            forma_pago: dto.forma_pago ?? null,
            glosa: dto.glosa ?? null,
            anulado: false,
            motivo_anulacion: null,
            observaciones: dto.observaciones ?? null,
            estado: 'ACTIVO',
            createdAt: ahora,
            updatedAt: ahora,
            deletedAt: null,
            tramite: { id: tramite.id } as Tramite,
            usuario: { id: dto.usuarios_id } as Usuario,
            usuarioCreador: { id: idUsuario } as Usuario,
          });

          const guardada = await repository.save(nuevaLiquidacion);

          await this.detalleService.crearDetalles(
            manager,
            guardada.id,
            detallesPreparados,
            idUsuario,
          );

          const resultado = await repository.findOne({
            where: { id: guardada.id },
            relations: {
              tramite: true,
              usuario: true,
              usuarioCreador: true,
              detalles: {
                arancelDetalle: true,
                tarifa: true,
              },
            },
          });

          if (!resultado) {
            throw new InternalServerErrorException(
              'No se pudo recuperar la liquidación registrada.',
            );
          }

          return resultado;
        },
      );

      return {
        message: 'Liquidación registrada correctamente.',
        data: liquidacion,
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El número de liquidación ya se encuentra registrado.',
        );
      }

      this.logger.error(
        'Error al crear liquidación.',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la liquidación.',
      );
    }
  }

  /**
   * Listar liquidaciones con filtros y paginación.
   */
  async listar(query: QueryLiquidacionDetalleDto) {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      startDate,
      endDate,
      sortOrder,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );
    }

    const condiciones: FindOptionsWhere<Liquidacion>[] = [];

    const filtrosBase: FindOptionsWhere<Liquidacion> = {
      deletedAt: IsNull(),
      ...(status && status !== 'TODOS'
        ? { estado: status }
        : !status
          ? { estado: 'ACTIVO' }
          : {}),
    };

    if (startDate || endDate) {
      const fechaInicio = startDate
        ? new Date(`${startDate}T00:00:00`)
        : new Date('1900-01-01T00:00:00');

      const fechaFin = endDate
        ? new Date(`${endDate}T23:59:59.999`)
        : new Date('2999-12-31T23:59:59.999');

      filtrosBase.fecha_liquidacion = Between(fechaInicio, fechaFin);
    }

    if (search?.trim()) {
      const termino = `%${search.trim()}%`;

      condiciones.push(
        {
          ...filtrosBase,
          nro_liquidacion: ILike(termino),
        },
        {
          ...filtrosBase,
          glosa: ILike(termino),
        },
        {
          ...filtrosBase,
          tramite: {
            nro_tramite: ILike(termino),
          },
        },
      );
    } else {
      condiciones.push(filtrosBase);
    }

    const [liquidaciones, total] =
      await this.liquidacionRepository.findAndCount({
        where: condiciones,
        relations: {
          tramite: true,
          usuario: true,
        },
        order: {
          fecha_liquidacion: sortOrder ?? 'DESC',
        },
        skip: (page - 1) * limit,
        take: limit,
      });

    const totalPages = Math.ceil(total / limit);

    return {
      items: liquidaciones,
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

  /**
   * Buscar liquidación por ID.
   */
  async buscarPorId(id: string): Promise<Liquidacion> {
    const liquidacion = await this.liquidacionRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
      relations: {
        tramite: true,
        usuario: true,
        usuarioCreador: true,
        usuarioActualizador: true,
        detalles: {
          arancelDetalle: true,
          tarifa: true,
        },
      },
    });

    if (!liquidacion) {
      throw new NotFoundException('No existe una liquidación con ese ID.');
    }

    return liquidacion;
  }

  /**
   * Buscar liquidaciones por trámite.
   */
  async buscarPorTramite(tramiteId: string): Promise<Liquidacion[]> {
    return this.liquidacionRepository.find({
      where: {
        tramites_id: tramiteId,
        deletedAt: IsNull(),
      },
      relations: {
        tramite: true,
        detalles: true,
      },
      order: {
        fecha_liquidacion: 'DESC',
      },
    });
  }

  /**
   * Anular liquidación.
   */
  async anular(
    id: string,
    motivo: string,
    idUsuario: string,
  ): Promise<{ message: string }> {
    if (!motivo?.trim()) {
      throw new BadRequestException('El motivo de anulación es obligatorio.');
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        const repositorio = manager.getRepository(Liquidacion);

        const liquidacion = await repositorio.findOne({
          where: {
            id,
            deletedAt: IsNull(),
          },
        });

        if (!liquidacion) {
          throw new NotFoundException('No existe una liquidación con ese ID.');
        }

        if (liquidacion.estado_liquidacion === 'PAGADO') {
          throw new ConflictException('No se puede anular una liquidación pagada.');
        }
        await impedirEdicionIngresoPagado(manager, liquidacion.ingreso_tramite_id);

        if (liquidacion.anulado) {
          throw new BadRequestException(
            'La liquidación ya se encuentra anulada.',
          );
        }

        const ahora = new Date();

        liquidacion.anulado = true;
        liquidacion.motivo_anulacion = motivo.trim();
        liquidacion.estado = 'INACTIVO';
        liquidacion.updatedAt = ahora;
        liquidacion.usuarios_update_id = idUsuario;
        liquidacion.usuarios_delete_id = idUsuario;
        liquidacion.deletedAt = ahora;

        await repositorio.save(liquidacion);
      });

      return {
        message: 'Liquidación anulada correctamente.',
      };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      this.logger.error(error, 'Error al anular liquidación.');

      throw new InternalServerErrorException(
        'No se pudo anular la liquidación.',
      );
    }
  }
}
