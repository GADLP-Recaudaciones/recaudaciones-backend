import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  EntityManager,
  IsNull,
  Repository,
  FindOptionsWhere,
  ILike,
} from 'typeorm';

import { LiquidacionDetalle } from './entities/liquidicacion-detalle.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { TarifaService } from 'src/modules/arancel/tarifa/tarifa.service';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { QueryLiquidacionDetalleDto } from './dto/query-liquidacion-detalle.dto';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { CreateLiquidacionDetalleDto } from './dto/create-liquidicacion-detalle.dto';

import {
  LiquidacionDetalleResponse,
  LiquidacionDetalleMessageResponse,
  DetalleLiquidacionPreparado,
} from './interface/liquidacion-detalle-response.interface';
import { mapearRespuesta } from './util/map-response-liquidacion-detalle.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { UpdateLiquidacionDetalleDto } from './dto/update-liquidicacion-detalle.dto';
import { CreateLiquidacionDetalleIndividualDto } from './dto/create-liquidacacion-detalle-ind.dto';

@Injectable()
export class LiquidacionDetalleService {
  private readonly logger = new Logger(LiquidacionDetalleService.name);

  constructor(
    @InjectRepository(LiquidacionDetalle)
    private readonly detalleRepository: Repository<LiquidacionDetalle>,

    private readonly dataSource: DataSource,

    private readonly tarifaService: TarifaService,
  ) {}

  /**
   * Obtener fecha para consultar la tarifa vigente.
   */
  obtenerFechaTarifa(fecha: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(fecha);
  }

  /**
   * Recalcular el monto total de una liquidación.
   * Utiliza exclusivamente ORM y operaciones de TypeScript.
   */
  private async recalcularTotal(
    manager: EntityManager,
    liquidacionId: string,
  ): Promise<void> {
    const detalleRepository = manager.getRepository(LiquidacionDetalle);
    const liquidacionRepository = manager.getRepository(Liquidacion);

    // Obtener subtotales de los detalles activos.
    const detalles = await detalleRepository.find({
      select: {
        subtotal: true,
      },
      where: {
        liquidacion_id: liquidacionId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    // Sumar en centavos para evitar errores de precisión decimal.
    const totalCentavos = detalles.reduce((total, detalle) => {
      return total + Math.round(Number(detalle.subtotal) * 100);
    }, 0);

    const montoTotal = (totalCentavos / 100).toFixed(2);

    const liquidacion = await liquidacionRepository.findOne({
      where: {
        id: liquidacionId,
      },
    });

    if (!liquidacion) {
      throw new NotFoundException('No existe la liquidación.');
    }

    liquidacion.monto_total = montoTotal;

    await liquidacionRepository.save(liquidacion);
  }

  /**
   * Validar existencia y estado de la liquidación.
   */
  private async validarLiquidacion(
    manager: EntityManager,
    liquidacionId: string,
  ): Promise<Liquidacion> {
    const liquidacion = await manager.getRepository(Liquidacion).findOne({
      where: {
        id: liquidacionId,
        deletedAt: IsNull(),
      },
    });

    if (!liquidacion) {
      throw new NotFoundException('No existe una liquidación con ese ID.');
    }

    if (liquidacion.anulado) {
      throw new BadRequestException(
        'No se pueden modificar detalles de una liquidación anulada.',
      );
    }

    if (liquidacion.estado !== 'ACTIVO') {
      throw new BadRequestException('La liquidación no se encuentra activa.');
    }

    return liquidacion;
  }

  /**
   * Crear detalles dentro de una transacción existente.
   */
  async crearEnTransaccion(
    manager: EntityManager,
    liquidacionId: string,
    detalles: CreateLiquidacionDetalleDto[],
    idUsuario: string,
    fechaLiquidacion: Date,
  ): Promise<LiquidacionDetalle[]> {
    const liquidacion = await this.validarLiquidacion(manager, liquidacionId);

    const repositorio = manager.getRepository(LiquidacionDetalle);
    const fecha = this.obtenerFechaTarifa(fechaLiquidacion);

    const registros: LiquidacionDetalle[] = [];

    for (const dto of detalles) {
      if (!Number.isInteger(dto.cantidad) || dto.cantidad <= 0) {
        throw new BadRequestException(
          'La cantidad de cada detalle debe ser mayor a cero.',
        );
      }

      const tarifa = await this.tarifaService.obtenerTarifaVigente(
        dto.arancel_det_id,
        fecha,
      );

      const precio = Number(tarifa.monto);
      const subtotal = dto.cantidad * precio;

      if (
        !Number.isFinite(precio) ||
        precio < 0 ||
        !Number.isFinite(subtotal)
      ) {
        throw new BadRequestException(
          'No se pudo calcular el subtotal del detalle.',
        );
      }

      const detalle = repositorio.create({
        liquidacion_id: liquidacion.id,
        arancel_det_id: dto.arancel_det_id,
        tarifa_id: tarifa.id,
        cantidad: dto.cantidad,
        precio_unitario: precio.toFixed(2),
        subtotal: subtotal.toFixed(2),
        nro_extracto: dto.nro_extracto ?? null,
        codigo_certificado: dto.codigo_certificado ?? null,
        codigo_resolucion: dto.codigo_resolucion ?? null,
        rango_vendidos: dto.rango_vendidos ?? null,
        descripcion_aplicada: dto.descripcion_aplicada,
        estado: 'ACTIVO',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        usuarios_created_id: idUsuario,
        usuarioCreador: { id: idUsuario } as Usuario,
      });

      registros.push(detalle);
    }

    const guardados = await repositorio.save(registros);

    await this.recalcularTotal(manager, liquidacion.id);

    return guardados;
  }

  /**
   * Crear un detalle de liquidación.
   */

  async crear(
    dto: CreateLiquidacionDetalleIndividualDto,
    idUsuario: string,
  ): Promise<LiquidacionDetalleMessageResponse> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const liquidacion = await this.validarLiquidacion(
          manager,
          dto.liquidacion_id,
        );

        await this.crearEnTransaccion(
          manager,
          liquidacion.id,
          [dto],
          idUsuario,
          liquidacion.fecha_liquidacion,
        );
      });

      return {
        message: 'Detalle de liquidación registrado correctamente.',
      };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El detalle que intenta registrar ya existe.',
        );
      }

      this.logger.error(
        'Error al crear detalle de liquidación.',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar el detalle de liquidación.',
      );
    }
  }

  async crearDetalles(
    manager: EntityManager,
    liquidacionId: string,
    detalles: DetalleLiquidacionPreparado[],
    idUsuario: string,
  ): Promise<LiquidacionDetalle[]> {
    const repository = manager.getRepository(LiquidacionDetalle);
    const ahora = new Date();

    const entidades = detalles.map((detalle) =>
      repository.create({
        liquidacion_id: liquidacionId,
        liquidacion: {
          id: liquidacionId,
        } as Liquidacion,

        arancel_det_id: detalle.arancel_det_id,
        tarifa_id: detalle.tarifa_id,

        tarifa: {
          id: detalle.tarifa_id,
          arancel_det_id: detalle.arancel_det_id,
        },

        cantidad: detalle.cantidad,
        precio_unitario: detalle.precio_unitario,
        subtotal: detalle.subtotal,

        nro_extracto: detalle.nro_extracto,
        codigo_certificado: detalle.codigo_certificado,
        codigo_resolucion: detalle.codigo_resolucion,
        rango_vendidos: detalle.rango_vendidos,

        descripcion_aplicada: detalle.descripcion_aplicada,

        estado: 'ACTIVO',
        createdAt: ahora,
        updatedAt: ahora,
        deletedAt: null,

        usuarios_created_id: idUsuario,
        usuarioCreador: {
          id: idUsuario,
        } as Usuario,
      }),
    );

    return repository.save(entidades);
  }

  /**
   * Listar detalles con filtros y paginación.
   */
  async listar(
    query: QueryLiquidacionDetalleDto,
  ): Promise<PaginatedResponse<LiquidacionDetalleResponse>> {
    const { page = 1, limit = 10, status, search, sortOrder } = query;

    const filtrosBase: FindOptionsWhere<LiquidacionDetalle> = {
      deletedAt: IsNull(),
      ...(status && status !== 'TODOS'
        ? { estado: status }
        : !status
          ? { estado: 'ACTIVO' }
          : {}),
    };

    const condiciones: FindOptionsWhere<LiquidacionDetalle>[] = [];

    if (search?.trim()) {
      const termino = `%${search.trim()}%`;

      condiciones.push(
        {
          ...filtrosBase,
          descripcion_aplicada: ILike(termino),
        },
        {
          ...filtrosBase,
          nro_extracto: ILike(termino),
        },
        {
          ...filtrosBase,
          codigo_certificado: ILike(termino),
        },
      );
    } else {
      condiciones.push(filtrosBase);
    }

    const [detalles, total] = await this.detalleRepository.findAndCount({
      where: condiciones,
      relations: {
        liquidacion: true,
        arancelDetalle: true,
        tarifa: true,
      },
      order: {
        createdAt: sortOrder ?? 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    const items = detalles.map((detalle) => mapearRespuesta(detalle));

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

  /**
   * Buscar detalle por ID.
   */
  async buscarPorId(id: string): Promise<LiquidacionDetalleResponse> {
    const detalle = await this.detalleRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
      relations: {
        liquidacion: true,
        arancelDetalle: true,
        tarifa: true,
        usuarioCreador: true,
        usuarioActualizador: true,
        usuarioEliminador: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de liquidación con ese ID.',
      );
    }

    return mapearRespuesta(detalle);
  }

  /**
   * Actualizar detalle de liquidación.
   */
  async actualizar(
    id: string,
    dto: UpdateLiquidacionDetalleDto,
    idUsuario: string,
  ): Promise<LiquidacionDetalleMessageResponse> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const repositorio = manager.getRepository(LiquidacionDetalle);

        const detalle = await repositorio.findOne({
          where: {
            id,
            deletedAt: IsNull(),
          },
        });

        if (!detalle) {
          throw new NotFoundException(
            'No existe un detalle de liquidación con ese ID.',
          );
        }

        await this.validarLiquidacion(manager, detalle.liquidacion_id);

        if (dto.cantidad !== undefined) {
          if (!Number.isInteger(dto.cantidad) || dto.cantidad <= 0) {
            throw new BadRequestException('La cantidad debe ser mayor a cero.');
          }

          const subtotal = dto.cantidad * Number(detalle.precio_unitario);

          detalle.cantidad = dto.cantidad;
          detalle.subtotal = subtotal.toFixed(2);
        }

        if (dto.nro_extracto !== undefined) {
          detalle.nro_extracto = dto.nro_extracto;
        }

        if (dto.codigo_certificado !== undefined) {
          detalle.codigo_certificado = dto.codigo_certificado;
        }

        if (dto.codigo_resolucion !== undefined) {
          detalle.codigo_resolucion = dto.codigo_resolucion;
        }

        if (dto.rango_vendidos !== undefined) {
          detalle.rango_vendidos = dto.rango_vendidos;
        }

        if (dto.descripcion_aplicada !== undefined) {
          detalle.descripcion_aplicada = dto.descripcion_aplicada;
        }

        detalle.updatedAt = new Date();
        detalle.usuarios_update_id = idUsuario;
        detalle.usuarioActualizador = {
          id: idUsuario,
        } as Usuario;

        await repositorio.save(detalle);

        await this.recalcularTotal(manager, detalle.liquidacion_id);
      });

      return {
        message: 'Detalle de liquidación actualizado correctamente.',
      };
    } catch (error: unknown) {
      this.logger.error(error, 'Error al actualizar detalle.');

      throw new InternalServerErrorException(
        'No se pudo actualizar el detalle de liquidación.',
      );
    }
  }

  /**
   * Cambiar estado de un detalle.
   * ACTIVO -> INACTIVO (eliminación lógica).
   * INACTIVO -> ACTIVO (restauración).
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<LiquidacionDetalleMessageResponse> {
    try {
      await this.dataSource.transaction(async (manager) => {
        const repositorio = manager.getRepository(LiquidacionDetalle);

        const detalle = await repositorio.findOne({
          where: {
            id,
            deletedAt: IsNull(),
          },
        });

        if (!detalle) {
          throw new NotFoundException(
            'No existe un detalle de liquidación con ese ID.',
          );
        }

        await this.validarLiquidacion(manager, detalle.liquidacion_id);

        const ahora = new Date();

        if (detalle.estado === 'ACTIVO') {
          detalle.estado = 'INACTIVO';
          detalle.deletedAt = ahora;
          detalle.usuarios_delete_id = idUsuario;
          detalle.usuarioEliminador = {
            id: idUsuario,
          } as Usuario;
        } else {
          detalle.estado = 'ACTIVO';
          detalle.deletedAt = null;
          detalle.usuarios_delete_id = null;
          detalle.usuarioEliminador = null;
        }

        detalle.updatedAt = ahora;
        detalle.usuarios_update_id = idUsuario;
        detalle.usuarioActualizador = {
          id: idUsuario,
        } as Usuario;

        await repositorio.save(detalle);

        await this.recalcularTotal(manager, detalle.liquidacion_id);
      });

      return {
        message: 'Estado del detalle cambiado correctamente.',
      };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(error, 'Error al cambiar estado del detalle.');

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del detalle.',
      );
    }
  }
}
