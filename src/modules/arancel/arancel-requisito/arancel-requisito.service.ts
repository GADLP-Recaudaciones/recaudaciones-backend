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
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  LessThanOrEqual,
  MoreThanOrEqual,
  Not,
  Repository,
} from 'typeorm';

import { ArancelRequisito } from './entities/arancel-requisito.entity';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';

import { CreateArancelRequisitoDto } from './dto/create-arancel-requisito.dto';
import { UpdateArancelRequisitoDto } from './dto/update-arancel-requisito.dto';

import {
  ArancelRequisitoResponse,
  ArancelRequisitoMessageResponse,
} from './interface/arancel-requisito-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { QueryArancelRequisitoDto } from './dto/query-arancel-tarifa.dto';
import { mapearRespuesta } from './util/map-response-arancel-tarifa.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CreateArancelRequisitoBulkDto } from './dto/create-arancel-requisito-bulk.dto';

@Injectable()
export class ArancelRequisitoService {
  private readonly logger = new Logger(ArancelRequisitoService.name);

  constructor(
    @InjectRepository(ArancelRequisito)
    private readonly arancelRequisitoRepository: Repository<ArancelRequisito>,

    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,

    @InjectRepository(Requisito)
    private readonly requisitoRepository: Repository<Requisito>,
  ) {}

  // Comprueba que el detalle del arancel exista y esté activo.
  private async validarDetalle(id: string): Promise<void> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de arancel activo con ese identificador',
      );
    }
  }

  // Comprueba que el requisito del catálogo exista y esté activo.
  private async validarRequisito(id: string): Promise<void> {
    const requisito = await this.requisitoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!requisito) {
      throw new NotFoundException(
        'No existe un requisito activo con ese identificador',
      );
    }
  }

  private async validarDuplicado(
    arancelDetalleId: string,
    requisitoId: string,
    idExcluir?: string,
  ): Promise<void> {
    const where: FindOptionsWhere<ArancelRequisito> = {
      arancel_detalle_id: arancelDetalleId,
      requisito_id: requisitoId,
    };

    if (idExcluir) {
      where.id = Not(idExcluir);
    }

    const existe = await this.arancelRequisitoRepository.findOne({
      where,
    });

    if (existe) {
      throw new ConflictException(
        'Este requisito ya se encuentra asociado al detalle del arancel',
      );
    }
  }

  /**
   * Obtiene el siguiente orden usando SOLO el ORM.
   * `findOne` con `order: { orden: 'DESC' }` sobre el detalle.
   */
  private async obtenerSiguienteOrden(
    manager: import('typeorm').EntityManager,
    arancelDetalleId: string,
  ): Promise<number> {
    const ultimo = await manager.findOne(ArancelRequisito, {
      where: { arancel_detalle_id: arancelDetalleId },
      order: { orden: 'DESC' },
      select: { orden: true },
    });

    return (ultimo?.orden ?? 0) + 1;
  }

  /**
   * Crea una asociación calculando el orden como MAX(orden)+1 dentro de
   * una transacción, evitando race conditions con otras inserciones.
   */
  async crear(dto: CreateArancelRequisitoDto, idUsuario: string) {
    return this.arancelRequisitoRepository.manager.transaction(
      async (manager) => {
        // 1) Verificar detalle activo
        const detalle = await manager.findOne(ArancelDetalle, {
          where: { id: dto.arancel_detalle_id, estado: 'ACTIVO' },
        });
        if (!detalle) {
          throw new NotFoundException(
            'No existe un detalle de arancel activo con ese identificador',
          );
        }

        // 2) Verificar requisito activo
        const requisito = await manager.findOne(Requisito, {
          where: { id: dto.requisito_id, estado: 'ACTIVO' },
        });
        if (!requisito) {
          throw new NotFoundException(
            'No existe un requisito activo con ese identificador',
          );
        }

        // 3) Validar duplicado
        const existente = await manager.findOne(ArancelRequisito, {
          where: {
            arancel_detalle_id: dto.arancel_detalle_id,
            requisito_id: dto.requisito_id,
          },
        });
        if (existente) {
          throw new ConflictException(
            'Este requisito ya se encuentra asociado al detalle del arancel',
          );
        }

        // 4) Calcular siguiente orden
        const orden = await this.obtenerSiguienteOrden(
          manager,
          dto.arancel_detalle_id,
        );

        // 5) Insertar con auditoría completa
        const ahora = new Date();

        const entidad = manager.create(ArancelRequisito, {
          arancel_detalle_id: dto.arancel_detalle_id,
          arancel_detalle: { id: dto.arancel_detalle_id } as ArancelDetalle,
          requisito_id: dto.requisito_id,
          requisito: { id: dto.requisito_id } as Requisito,
          orden,
          estado: 'ACTIVO',

          // 👇 auditoría (antes faltaba)
          _created_at: ahora,
          _updated_at: null,
          _deleted_at: null,
          _user_created: idUsuario,
          _user_created_relacion: { id: idUsuario } as Usuario,
          _user_update: null,
          _user_update_relacion: null,
          _user_delete: null,
          _user_delete_relacion: null,
        });

        return manager.save(entidad);
      },
    );
  }

  async crearEnBloque(
    dto: CreateArancelRequisitoBulkDto,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    const { arancel_detalle_id, requisitos } = dto;

    // Validar detalle
    await this.validarDetalle(arancel_detalle_id);

    // Evitar requisitos repetidos dentro del arreglo
    const idsRequisitos = requisitos.map((r) => r.requisito_id);

    if (new Set(idsRequisitos).size !== idsRequisitos.length) {
      throw new ConflictException('La lista contiene requisitos duplicados');
    }

    // Validar requisitos existentes y activos
    const requisitosActivos = await this.requisitoRepository.find({
      where: {
        id: In(idsRequisitos),
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (requisitosActivos.length !== idsRequisitos.length) {
      throw new NotFoundException(
        'Uno o más requisitos no existen o están inactivos',
      );
    }

    // Validar asociaciones existentes
    const existentes = await this.arancelRequisitoRepository.find({
      where: {
        arancel_detalle_id,
        requisito_id: In(idsRequisitos),
      },
    });

    if (existentes.length > 0) {
      throw new ConflictException(
        'Uno o más requisitos ya están asociados a este detalle de arancel',
      );
    }

    const ahora = new Date();

    try {
      return await this.arancelRequisitoRepository.manager.transaction(
        async (manager) => {
          // Calcular orden base con el ORM.
          const ultimo = await manager.findOne(ArancelRequisito, {
            where: { arancel_detalle_id },
            order: { orden: 'DESC' },
            select: { orden: true },
          });

          const ordenBase = ultimo?.orden ?? 0;

          const registros = requisitos.map((requisito, index) =>
            manager.create(ArancelRequisito, {
              arancel_detalle_id,
              arancel_detalle: { id: arancel_detalle_id } as ArancelDetalle,
              requisito_id: requisito.requisito_id,
              requisito: { id: requisito.requisito_id } as Requisito,
              // 👇 orden calculado en backend, uno detrás de otro
              orden: ordenBase + index + 1,
              estado: 'ACTIVO',
              _created_at: ahora,
              _updated_at: null,
              _deleted_at: null,
              _user_created: idUsuario,
              _user_created_relacion: { id: idUsuario } as Usuario,
              _user_update: null,
              _user_delete: null,
            }),
          );

          await manager.save(ArancelRequisito, registros);

          return {
            message: `${registros.length} requisito(s) asociado(s) correctamente al arancel`,
          };
        },
      );
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Uno o más requisitos ya están asociados a este detalle de arancel',
        );
      }

      this.logger.error(
        `Error al asociar requisitos en bloque. Detalle: ${arancel_detalle_id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron asociar los requisitos al arancel',
      );
    }
  }

  /**
   * Listar paginado usando SOLO el ORM.
   * El `search` se resuelve con `ILike` sobre las columnas de las relaciones,
   * y las relaciones se cargan con `relations`.
   */
  async listar(
    query: QueryArancelRequisitoDto,
  ): Promise<PaginatedResponse<ArancelRequisitoResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
      sortOrder = 'DESC',
      search,
      startDate,
      endDate,
      status,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final',
      );
    }

    const camposOrdenamientoValidos = [
      '_created_at',
      'orden',
      'estado',
    ] as const;

    type CampoOrdenamiento = (typeof camposOrdenamientoValidos)[number];

    const campoOrdenamiento: CampoOrdenamiento = (
      camposOrdenamientoValidos as readonly string[]
    ).includes(sortBy)
      ? (sortBy as CampoOrdenamiento)
      : '_created_at';

    const where: FindOptionsWhere<ArancelRequisito>[] = [];

    const estadoFiltro =
      status && status !== 'TODOS'
        ? status
        : status === undefined
          ? 'ACTIVO'
          : undefined;

    // 1) Búsqueda por texto (OR) sobre relaciones
    if (search) {
      const patron = `%${search}%`;

      // Buscar coincidencias en arancel_detalle
      const detalles = await this.arancelDetalleRepository.find({
        where: [{ nro_arancel: ILike(patron) }, { descripcion: ILike(patron) }],
        select: { id: true },
      });

      // Buscar coincidencias en requisito
      const requisitos = await this.requisitoRepository.find({
        where: [{ codigo: ILike(patron) }, { descripcion: ILike(patron) }],
        select: { id: true },
      });

      const detallesIds = detalles.map((d) => d.id);
      const requisitosIds = requisitos.map((r) => r.id);

      if (detallesIds.length === 0 && requisitosIds.length === 0) {
        return {
          items: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: page > 1,
          },
        };
      }

      if (detallesIds.length > 0) {
        where.push({ arancel_detalle_id: In(detallesIds) });
      }
      if (requisitosIds.length > 0) {
        where.push({ requisito_id: In(requisitosIds) });
      }
    } else {
      where.push({});
    }

    // 2) Filtros adicionales (estado, fechas) aplicados a cada combinación
    const whereConFiltros: FindOptionsWhere<ArancelRequisito>[] = where.map(
      (condicion) => {
        const base: FindOptionsWhere<ArancelRequisito> = { ...condicion };

        if (estadoFiltro) {
          base.estado = estadoFiltro;
        }

        if (startDate || endDate) {
          // Para rangos de fechas usamos Between / MoreThanOrEqual / LessThanOrEqual
          if (startDate && endDate) {
            base._created_at = Between(
              new Date(`${startDate}T00:00:00.000`),
              new Date(`${endDate}T23:59:59.999`),
            );
          } else if (startDate) {
            base._created_at = MoreThanOrEqual(
              new Date(`${startDate}T00:00:00.000`),
            );
          } else if (endDate) {
            base._created_at = LessThanOrEqual(
              new Date(`${endDate}T23:59:59.999`),
            );
          }
        }

        return base;
      },
    );

    const skip = (page - 1) * limit;

    try {
      const [registros, total] =
        await this.arancelRequisitoRepository.findAndCount({
          where: whereConFiltros,
          relations: {
            arancel_detalle: true,
            requisito: true,
            _user_created_relacion: true,
            _user_update_relacion: true,
          },
          order: { [campoOrdenamiento]: sortOrder },
          skip,
          take: limit,
        });

      const items = registros.map((registro) => mapearRespuesta(registro));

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
        `Error al listar requisitos de arancel. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron listar los requisitos de arancel',
      );
    }
  }

  async buscarPorId(id: string): Promise<ArancelRequisitoResponse> {
    const registro = await this.arancelRequisitoRepository.findOne({
      where: { id },
      relations: {
        arancel_detalle: true,
        requisito: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
    });

    if (!registro) {
      throw new NotFoundException(
        'No existe un requisito de arancel con ese identificador',
      );
    }

    return mapearRespuesta(registro);
  }

  async listarPorDetalle(
    detalleId: string,
    query: QueryArancelRequisitoDto,
  ): Promise<PaginatedResponse<ArancelRequisitoResponse>> {
    await this.validarDetalle(detalleId);

    const { page = 1, limit = 10, sortOrder = 'ASC', status } = query;

    const where: FindOptionsWhere<ArancelRequisito> = {
      arancel_detalle_id: detalleId,
      _deleted_at: IsNull(),
    };

    if (status && status !== 'TODOS') {
      where.estado = status;
    } else if (!status) {
      where.estado = 'ACTIVO';
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] =
        await this.arancelRequisitoRepository.findAndCount({
          where,
          relations: {
            arancel_detalle: true,
            requisito: true,
            _user_created_relacion: true,
            _user_update_relacion: true,
          },
          order: { orden: sortOrder, _created_at: 'DESC' },
          skip,
          take: limit,
        });

      const items = registros.map((registro) => mapearRespuesta(registro));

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
        `Error al listar requisitos del detalle: ${detalleId}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener los requisitos del detalle',
      );
    }
  }

  async actualizar(
    id: string,
    dto: UpdateArancelRequisitoDto,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    const registro = await this.arancelRequisitoRepository.findOne({
      where: { id },
    });

    if (!registro) {
      throw new NotFoundException(
        'No existe un requisito de arancel con ese identificador',
      );
    }

    if (registro.estado !== 'ACTIVO' || registro._deleted_at) {
      throw new ConflictException(
        'No se puede actualizar un requisito de arancel inactivo',
      );
    }

    const detalleId = dto.arancel_detalle_id ?? registro.arancel_detalle_id;
    const requisitoId = dto.requisito_id ?? registro.requisito_id;

    if (dto.arancel_detalle_id) {
      await this.validarDetalle(detalleId);
    }

    if (dto.requisito_id) {
      await this.validarRequisito(requisitoId);
    }

    if (
      detalleId !== registro.arancel_detalle_id ||
      requisitoId !== registro.requisito_id
    ) {
      await this.validarDuplicado(detalleId, requisitoId, id);
    }

    if (dto.orden !== undefined && dto.orden !== registro.orden) {
      const ordenOcupado = await this.arancelRequisitoRepository.findOne({
        where: {
          arancel_detalle_id: detalleId,
          orden: dto.orden,
          id: Not(id),
        },
      });

      if (ordenOcupado) {
        throw new ConflictException({
          message: `El orden ${dto.orden} ya está ocupado por otro requisito en este arancel. Elige otro número.`,
        });
      }
    }

    // Solo asignamos lo que llegó
    if (dto.arancel_detalle_id !== undefined) {
      registro.arancel_detalle_id = dto.arancel_detalle_id;
      registro.arancel_detalle = {
        id: dto.arancel_detalle_id,
      } as ArancelDetalle;
    }

    if (dto.requisito_id !== undefined) {
      registro.requisito_id = dto.requisito_id;
      registro.requisito = { id: dto.requisito_id } as Requisito;
    }

    if (dto.orden !== undefined) {
      registro.orden = dto.orden;
    }

    registro._user_update = idUsuario;
    registro._user_update_relacion = { id: idUsuario } as Usuario;
    registro._updated_at = new Date();

    try {
      await this.arancelRequisitoRepository.save(registro);

      return {
        message: 'Requisito de arancel actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException({
          message:
            'El orden ingresado ya está ocupado por otro requisito en este arancel.',
        });
      }

      this.logger.error(
        `Error al actualizar requisito de arancel. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el requisito de arancel',
      );
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    const registro = await this.arancelRequisitoRepository.findOne({
      where: { id },
    });

    if (!registro) {
      throw new NotFoundException(
        'No existe un requisito de arancel con ese identificador',
      );
    }

    const nuevoEstado = registro.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    if (nuevoEstado === 'ACTIVO') {
      await this.validarDuplicado(
        registro.arancel_detalle_id,
        registro.requisito_id,
        registro.id,
      );
    }

    registro.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      registro._user_delete = idUsuario;
      registro._user_delete_relacion = { id: idUsuario } as Usuario;
      registro._deleted_at = new Date();

      registro._user_update = null;
      registro._user_update_relacion = null;
      registro._updated_at = null;
    } else {
      registro._user_update = idUsuario;
      registro._user_update_relacion = { id: idUsuario } as Usuario;
      registro._updated_at = new Date();

      registro._user_delete = null;
      registro._user_delete_relacion = null;
      registro._deleted_at = null;
    }

    try {
      await this.arancelRequisitoRepository.save(registro);

      return {
        message: `Requisito de arancel ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del requisito de arancel. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del requisito de arancel',
      );
    }
  }
}
