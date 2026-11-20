import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  DataSource,
  FindOptionsWhere,
  IsNull,
  LessThan,
  Like,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { Cotizacion } from './entities/cotizacion.entity';
import { CreateCotizacionDto } from './dto/create-cotizacion.dto';
import { QueryCotizacionDto } from './dto/query-cotizacion.dto';

import {
  CotizacionMessageResponse,
  CotizacionResponse,
} from './interface/cotizacion-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

import { mapearRespuestaCotizacion } from './util/map-response-cotizacion.util';

import { CotizacionDetalleService } from '../cotizacion-detalle/cotizacion-detalle.service';

import { TramiteService } from 'src/modules/tramite/tramite/tramite.service';
import { ArancelDetalleService } from 'src/modules/arancel/arancel-detalle/arancel-detalle.service';
import { ArancelTarifaService as TarifaService } from 'src/modules/arancel/arancel-tarifa/arancel-tarifa.service';

import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import {
  convertirACentavos,
  convertirAImporte,
  generarNumeroCotizacion,
  obtenerFechaLocal,
} from './util/conversiones-cotizacion.util';
import { CotizacionDetallePreparado } from '../cotizacion-detalle/interface/cotizacion-response-interface';

@Injectable()
export class CotizacionService {
  private readonly logger = new Logger(CotizacionService.name);

  constructor(
    @InjectRepository(Cotizacion)
    private readonly cotizacionRepository: Repository<Cotizacion>,
    private readonly dataSource: DataSource,
    private readonly tramiteService: TramiteService,
    private readonly arancelDetalleService: ArancelDetalleService,
    private readonly tarifaService: TarifaService,
    @Inject(forwardRef(() => CotizacionDetalleService))
    private readonly cotizacionDetalleService: CotizacionDetalleService,
  ) {}

  async crear(
    dto: CreateCotizacionDto,
    idUsuario: string,
  ): Promise<CotizacionMessageResponse> {
    if (!dto.detalles || dto.detalles.length === 0) {
      throw new BadRequestException(
        'La cotización debe contener al menos un detalle',
      );
    }

    await this.tramiteService.verificarTramiteActivo(dto.tramite_id);

    const ahora = new Date();
    const fechaAplicacion = obtenerFechaLocal(ahora);

    const detallesPreparados: CotizacionDetallePreparado[] = [];
    let montoTotalCentavos = 0;

    for (const detalleDto of dto.detalles) {
      if (!Number.isInteger(detalleDto.cantidad) || detalleDto.cantidad <= 0) {
        throw new BadRequestException(
          'La cantidad debe ser un número entero mayor a cero',
        );
      }

      const arancel =
        await this.arancelDetalleService.obtenerArancelDetalleActivo(
          detalleDto.arancel_det_id,
        );

      // tarifa_id es obligatorio en la entidad CotizacionDetalle.
      const tarifa = await this.tarifaService.obtenerTarifaVigente(
        arancel.id,
        fechaAplicacion,
      );

      let precioUnitario: number;

      if (!arancel.monto_variable) {
        if (detalleDto.precio_unitario !== undefined) {
          throw new BadRequestException(
            `El arancel ${arancel.nro_arancel} no permite ingresar un precio manual`,
          );
        }

        precioUnitario = Number(tarifa.monto);
      } else {
        if (detalleDto.precio_unitario === undefined) {
          throw new BadRequestException(
            `Debe ingresar el precio unitario para el arancel ${arancel.nro_arancel}`,
          );
        }

        precioUnitario = detalleDto.precio_unitario;
      }

      const precioCentavos = convertirACentavos(precioUnitario);
      const subtotalCentavos = precioCentavos * detalleDto.cantidad;

      if (!Number.isSafeInteger(subtotalCentavos)) {
        throw new BadRequestException(
          'El subtotal supera el rango numérico permitido',
        );
      }

      montoTotalCentavos += subtotalCentavos;

      if (!Number.isSafeInteger(montoTotalCentavos)) {
        throw new BadRequestException(
          'El monto total supera el rango numérico permitido',
        );
      }

      detallesPreparados.push({
        arancel_det_id: arancel.id,
        tarifa_id: tarifa.id,
        descripcion_aplicada: arancel.descripcion,
        cantidad: detalleDto.cantidad,
        precio_unitario: convertirAImporte(precioCentavos),
        subtotal: convertirAImporte(subtotalCentavos),
      });
    }

    const montoCotizado = convertirAImporte(montoTotalCentavos);

    try {
      await this.dataSource.transaction('SERIALIZABLE', async (manager) => {
        const repository = manager.getRepository(Cotizacion);

        const cotizacion = repository.create({
          id_tramite: dto.tramite_id,
          tramite: {
            id: dto.tramite_id,
          },
          nro_cotizacion: generarNumeroCotizacion(ahora),
          fecha_cotizacion: ahora,
          monto_cotizado: montoCotizado,
          valida_hasta: dto.valida_hasta ?? null,
          estado: 'ACTIVO',
          _user_created: idUsuario,
          usuarioCreador: { id: idUsuario } as Usuario,
        });

        const guardada = await repository.save(cotizacion);

        await this.cotizacionDetalleService.crearDetalles(
          manager,
          guardada.id,
          detallesPreparados,
          idUsuario,
        );

        return guardada;
      });

      return {
        message: 'Cotización registrada correctamente',
      };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una cotización con el número generado',
        );
      }

      this.logger.error(
        `Error al crear cotización. Trámite: ${dto.tramite_id}, Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la cotización',
      );
    }
  }

  async listar(
    query: QueryCotizacionDto,
  ): Promise<PaginatedResponse<CotizacionResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      search,
      startDate,
      endDate,
      status = 'ACTIVO',
    } = query;

    // Validar paginación.
    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException(
        'El número de página debe ser mayor que cero.',
      );
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        'El límite debe estar entre 1 y 100 registros.',
      );
    }

    // Validar rango de fechas.
    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    // Validar estados.
    const estadosPermitidos = ['ACTIVO', 'INACTIVO', 'TODOS'];

    if (!estadosPermitidos.includes(status)) {
      throw new BadRequestException('El estado solicitado no es válido.');
    }

    // Validar campos de ordenamiento.
    const camposOrdenamiento = [
      'createdAt',
      'fecha_cotizacion',
      'nro_cotizacion',
      'monto_cotizado',
    ];

    if (!camposOrdenamiento.includes(sortBy)) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    // Validar dirección.
    const orden = String(sortOrder).toUpperCase();

    if (orden !== 'ASC' && orden !== 'DESC') {
      throw new BadRequestException('El ordenamiento debe ser ASC o DESC.');
    }

    try {
      // Construcción de condiciones ORM.
      const where: FindOptionsWhere<Cotizacion> = {
        deletedAt: IsNull(),
      };

      // Filtro por estado.
      if (status !== 'TODOS') {
        where.estado = status;
      }

      // Búsqueda por número de cotización.
      if (search?.trim()) {
        where.nro_cotizacion = Like(`%${search.trim()}%`);
      }

      // Filtro de fecha inicial.
      if (startDate) {
        where.fecha_cotizacion = MoreThanOrEqual(
          new Date(`${startDate}T00:00:00`),
        );
      }

      // Filtro de fecha final.
      if (endDate) {
        const fechaFinal = new Date(`${endDate}T00:00:00`);

        fechaFinal.setDate(fechaFinal.getDate() + 1);

        where.fecha_cotizacion = startDate
          ? Between(
              new Date(`${startDate}T00:00:00`),
              new Date(fechaFinal.getTime() - 1),
            )
          : LessThan(fechaFinal);
      }

      // Paginación.
      const skip = (page - 1) * limit;

      const [registros, total] = await this.cotizacionRepository.findAndCount({
        where,
        relations: {
          usuarioCreador: true,
        },
        order: {
          [sortBy]: orden,
          id: 'ASC',
        },
        skip,
        take: limit,
      });

      // Mapear respuesta.
      const items = registros.map((registro) =>
        mapearRespuestaCotizacion(registro),
      );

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
    } catch (error: unknown) {
      this.logger.error(
        `Error al listar cotizaciones. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron listar las cotizaciones.',
      );
    }
  }

  async buscarPorId(id: string): Promise<CotizacionResponse> {
    const cotizacion = await this.cotizacionRepository.findOne({
      where: { id },
      relations: {
        detalles: true,
        usuarioCreador: true,
      },
    });

    if (!cotizacion || cotizacion.deletedAt) {
      throw new NotFoundException(
        'No existe una cotización con ese identificador',
      );
    }

    return mapearRespuestaCotizacion(cotizacion);
  }

  async buscarPorNumero(numero: string): Promise<CotizacionResponse> {
    const cotizacion = await this.cotizacionRepository.findOne({
      where: {
        nro_cotizacion: numero,
        deletedAt: IsNull(),
      },
      relations: {
        detalles: true,
        usuarioCreador: true,
      },
    });

    if (!cotizacion) {
      throw new NotFoundException('No existe una cotización con ese número');
    }

    return mapearRespuestaCotizacion(cotizacion);
  }

  async listarPorTramite(
    tramiteId: string,
    query: QueryCotizacionDto,
  ): Promise<PaginatedResponse<CotizacionResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      status = 'ACTIVO',
    } = query;

    // Validar UUID del trámite.
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        tramiteId,
      )
    ) {
      throw new BadRequestException(
        'El identificador del trámite no es un UUID válido.',
      );
    }

    // Validar paginación.
    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException(
        'El número de página debe ser mayor que cero.',
      );
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        'El límite debe estar entre 1 y 100 registros.',
      );
    }

    // Validar estados.
    const estadosPermitidos = ['ACTIVO', 'INACTIVO', 'TODOS'];

    if (!estadosPermitidos.includes(status)) {
      throw new BadRequestException(
        'El estado solicitado no es válido. Valores permitidos: ACTIVO, INACTIVO, TODOS.',
      );
    }

    // Validar campos de ordenamiento.
    const camposOrdenamiento = [
      'createdAt',
      'fecha_cotizacion',
      'nro_cotizacion',
      'monto_cotizado',
    ];

    if (!camposOrdenamiento.includes(sortBy)) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    // Validar dirección de ordenamiento.
    const orden = String(sortOrder).toUpperCase();

    if (!['ASC', 'DESC'].includes(orden)) {
      throw new BadRequestException('El ordenamiento debe ser ASC o DESC.');
    }

    try {
      // Construir condiciones ORM.
      const where: FindOptionsWhere<Cotizacion> = {
        tramite: {
          id: tramiteId,
        },
        deletedAt: IsNull(),
      };
      // Filtro por estado.
      if (status !== 'TODOS') {
        where.estado = status;
      }

      // Paginación.
      const skip = (page - 1) * limit;

      const [registros, total] = await this.cotizacionRepository.findAndCount({
        where,
        relations: {
          usuarioCreador: true,
        },
        order: {
          [sortBy]: orden,
          id: 'ASC',
        },
        skip,
        take: limit,
      });

      // Mapear respuesta.
      const items = registros.map((registro) =>
        mapearRespuestaCotizacion(registro),
      );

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
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Error al listar cotizaciones del trámite: ${tramiteId}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron listar las cotizaciones del trámite.',
      );
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<CotizacionMessageResponse> {
    const cotizacion = await this.cotizacionRepository.findOne({
      where: { id },
    });

    if (!cotizacion) {
      throw new NotFoundException(
        'No existe una cotización con ese identificador',
      );
    }

    const nuevoEstado = cotizacion.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    cotizacion.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      cotizacion._user_delete = idUsuario;
      cotizacion.deletedAt = new Date();
      cotizacion._user_update = null;
      cotizacion.updatedAt = null as unknown as Date;
    } else {
      cotizacion._user_update = idUsuario;
      cotizacion.updatedAt = new Date();
      cotizacion._user_delete = null;
      cotizacion.deletedAt = null;
    }

    try {
      await this.cotizacionRepository.save(cotizacion);

      return {
        message: `Cotización ${nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de cotización. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado de la cotización',
      );
    }
  }
}
