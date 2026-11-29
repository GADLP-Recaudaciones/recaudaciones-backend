import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, IsNull, Repository } from 'typeorm';

import { ArancelDetalle } from './entities/arancel-detalle.entity';
import { CreateArancelDetalleDto } from './dto/create-arancel-detalle.dto';
import { UpdateArancelDetalleDto } from './dto/update-arancel-detalle.dto';
import { QueryArancelDetalleDto } from './dto/query-arancel-detalle.dto';

import {
  ArancelDetalleResponse,
  ArancelDetalleMessageResponse,
  ArancelDetalleIdResponse,
} from './interface/arancel-detalle-response.interface';

import { mapearRespuesta } from './util/map-response-arancel-detalle.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Injectable()
export class ArancelDetalleService {
  private readonly logger = new Logger(ArancelDetalleService.name);

  constructor(
    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,
  ) {}

  /** Compatibilidad para los procesos de trámites que consultan el detalle vigente. */
  async obtenerArancelDetalleActivo(id: string): Promise<ArancelDetalle> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
      relations: {
        unidad_ejecutora: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel activo con ese identificador',
      );
    }

    return detalle;
  }

  /** Valida que el detalle pertenezca al tipo de arancel solicitado. */
  async validarArancelTipo(
    arancelDetalleId: string,
    tipoArancelId: string,
  ): Promise<void> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id: arancelDetalleId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
      relations: {
        unidad_ejecutora: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel activo con ese identificador',
      );
    }

    if (detalle.unidad_ejecutora.tipo_arancel_id !== tipoArancelId) {
      throw new ConflictException(
        'El arancel no corresponde al tipo seleccionado',
      );
    }
  }

  /*
   * Registrar un nuevo arancel detalle.
   */
  async crear(
    dto: CreateArancelDetalleDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const existe = await this.arancelDetalleRepository.findOne({
      where: {
        arancel_general_id: dto.arancel_general_id,
        unidad_ejecutora_id: dto.unidad_ejecutora_id,
        nro_arancel: dto.nro_arancel,
      },
    });

    if (existe) {
      throw new ConflictException(
        'Ya existe un arancel con ese número para esta unidad ejecutora',
      );
    }

    const detalle = this.arancelDetalleRepository.create({
      ...dto,
      monto: dto.monto_variable && dto.monto != null ? String(dto.monto) : null,
      estado: 'ACTIVO',
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_update: null,
      _user_delete: null,
    });

    try {
      await this.arancelDetalleRepository.save(detalle);

      return {
        message: 'Arancel detalle registrado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El arancel detalle ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al crear arancel detalle. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo guardar el registro');
    }
  }

  /*
   * Listar aranceles detalle con paginación y filtros.
   */
  async listar(
    query: QueryArancelDetalleDto,
  ): Promise<PaginatedResponse<ArancelDetalleResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
      sortOrder = 'DESC',
      search,
      status,
      grupo,
    } = query;

    const camposOrdenamiento: Record<string, keyof ArancelDetalle> = {
      _created_at: '_created_at',
      nro_arancel: 'nro_arancel',
      descripcion: 'descripcion',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[String(sortBy)];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const estado =
      status && status !== 'TODOS' ? status : !status ? 'ACTIVO' : undefined;

    const relaciones = {
      arancel_general: true,
      unidad_ejecutora: true,
      padre: true,
      _user_created_relacion: true,
      _user_update_relacion: true,
      _user_delete_relacion: true,
    };

    const where: FindOptionsWhere<ArancelDetalle>[] = [];

    const filtroBase: FindOptionsWhere<ArancelDetalle> = {};

    if (estado) {
      filtroBase.estado = estado;
    }

    if (grupo) {
      filtroBase.grupo = grupo;
    }

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      where.push(
        {
          ...filtroBase,
          nro_arancel: busqueda,
        },
        {
          ...filtroBase,
          descripcion: busqueda,
        },
        {
          ...filtroBase,
          arancel_general: {
            nombre: busqueda,
          },
        },
        {
          ...filtroBase,
          unidad_ejecutora: {
            nombre: busqueda,
          },
        },
        {
          ...filtroBase,
          unidad_ejecutora: {
            codigo: busqueda,
          },
        },
      );
    } else {
      where.push(filtroBase);
    }

    try {
      const [registros, total] =
        await this.arancelDetalleRepository.findAndCount({
          relations: relaciones,
          where,
          order: {
            [campoOrdenamiento]: sortOrder,
          },
          skip: (page - 1) * limit,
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
    } catch (error) {
      this.logger.error(
        `Error al listar aranceles detalle. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /*
   * Buscar un arancel detalle por su identificador.
   */
  async buscarPorId(id: string): Promise<ArancelDetalleResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
      relations: {
        arancel_general: true,
        unidad_ejecutora: true,
        padre: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    return mapearRespuesta(detalle);
  }

  /*
   * Actualizar un arancel detalle.
   */
  async actualizar(
    id: string,
    dto: UpdateArancelDetalleDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    if (detalle.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede actualizar un arancel detalle inactivo',
      );
    }
    const idPadre =
      dto.padre_id !== undefined ? dto.padre_id : detalle.padre_id;

    await this.validarArancelPadre(idPadre, id);

    const arancelGeneralId =
      dto.arancel_general_id ?? detalle.arancel_general_id;

    const unidadEjecutoraId =
      dto.unidad_ejecutora_id ?? detalle.unidad_ejecutora_id;

    const nroArancel = dto.nro_arancel ?? detalle.nro_arancel;

    const duplicado = await this.arancelDetalleRepository
      .createQueryBuilder('detalle')
      .where('detalle.arancel_general_id = :arancelGeneralId', {
        arancelGeneralId,
      })
      .andWhere('detalle.unidad_ejecutora_id = :unidadEjecutoraId', {
        unidadEjecutoraId,
      })
      .andWhere('detalle.nro_arancel = :nroArancel', {
        nroArancel,
      })
      .andWhere('detalle.id != :id', { id })
      .getOne();

    if (duplicado) {
      throw new ConflictException(
        'Ya existe otro arancel con ese número para esta unidad ejecutora',
      );
    }

    const montoVariable = dto.monto_variable ?? detalle.monto_variable;
    const monto = dto.monto ?? detalle.monto;

    Object.assign(detalle, {
      ...dto,
      monto: montoVariable ? monto : null,
    });

    detalle._user_update = idUsuario;
    detalle._user_update_relacion = {
      id: idUsuario,
    } as Usuario;
    detalle._updated_at = new Date();

    try {
      await this.arancelDetalleRepository.save(detalle);

      return {
        message: 'Arancel detalle actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El arancel detalle ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al actualizar arancel detalle. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el registro',
      );
    }
  }

  /*
   * Cambiar estado de un arancel detalle.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    const nuevoEstado = detalle.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    detalle.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      detalle._user_delete = idUsuario;
      detalle._user_delete_relacion = {
        id: idUsuario,
      } as Usuario;
      detalle._deleted_at = new Date();
    } else {
      detalle._user_delete = null;
      detalle._user_delete_relacion = null;
      detalle._deleted_at = null;

      detalle._user_update = idUsuario;
      detalle._user_update_relacion = {
        id: idUsuario,
      } as Usuario;
      detalle._updated_at = new Date();
    }

    try {
      await this.arancelDetalleRepository.save(detalle);

      return {
        message: `Arancel detalle ${
          nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
        } correctamente`,
      };
    } catch (error) {
      this.logger.error(
        `Error al cambiar estado de arancel detalle. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del registro',
      );
    }
  }
  async findById(id: string): Promise<ArancelDetalleIdResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
      },
      relations: {
        arancel_general: true,
        unidad_ejecutora: true,
        padre: true,
        requisitos: {
          requisito: true,
        },
        tarifas: true,
      },
      order: {
        requisitos: {
          orden: 'ASC',
        },
      },
    });

    if (!detalle) {
      throw new NotFoundException('No se encontró el detalle del arancel.');
    }

    return {
      id: detalle.id,
      nro_arancel: detalle.nro_arancel,
      grupo: detalle.grupo,
      descripcion: detalle.descripcion,
      monto_variable: detalle.monto_variable,
      monto: detalle.monto,
      estado: detalle.estado,
      _created_at: detalle._created_at,
      _updated_at: detalle._updated_at,
      _deleted_at: detalle._deleted_at,
      _user_created: detalle._user_created,
      _user_update: detalle._user_update,
      _user_delete: detalle._user_delete,
      padre_id: detalle.padre_id,
      padre: detalle.padre
        ? {
            id: detalle.padre.id,
            nro_arancel: detalle.padre.nro_arancel,
            descripcion: detalle.padre.descripcion,
          }
        : null,
      requisitos: detalle.requisitos
        .filter(
          (item) =>
            item.estado === 'ACTIVO' &&
            item._deleted_at === null &&
            item.requisito.estado === 'ACTIVO' &&
            item.requisito.deletedAt === null,
        )
        .sort((a, b) => a.orden - b.orden)
        .map((item) => ({
          requisito_id: item.requisito_id,
          codigo: item.requisito.codigo,
          descripcion: item.requisito.descripcion,
          orden: item.orden,
        })),

      tarifas: (detalle.tarifas ?? [])
        .filter((t) => t._deleted_at === null)
        .sort((a, b) => {
          // Ordena por vigente_desde descendente (la mas reciente primero).
          // Si prefieres ascendente, invierte la resta.
          return (
            new Date(b.vigente_desde).getTime() -
            new Date(a.vigente_desde).getTime()
          );
        })
        .map((t) => ({
          id: t.id,
          vigente_desde: t.vigente_desde,
          vigente_hasta: t.vigente_hasta,
          monto: t.monto,
          estado: t.estado,
        })),
    };
  }

  private async validarArancelPadre(
    idPadre: string | null | undefined,
    idActual?: string,
  ): Promise<void> {
    if (!idPadre) return;

    if (idActual && idPadre === idActual) {
      throw new BadRequestException(
        'Un arancel detalle no puede ser su propio padre',
      );
    }

    const padre = await this.arancelDetalleRepository.findOne({
      where: {
        id: idPadre,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!padre) {
      throw new NotFoundException(
        'No existe un arancel padre activo con ese identificador',
      );
    }
  }
}
