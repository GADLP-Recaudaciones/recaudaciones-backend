import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, IsNull, Not, Repository } from 'typeorm';

import { ArancelDetalle } from './entities/arancel-detalle.entity';
import { CreateArancelDetalleDto } from './dto/create-arancel-detalle.dto';
import { UpdateArancelDetalleDto } from './dto/update-arancel-detalle.dto';
import { QueryArancelDetalleDto } from './dto/query-arancel-detalle.dto';

import {
  ArancelDetalleResponse,
  ArancelDetalleMessageResponse,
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
        _deleted_at: IsNull(),
      },
    });

    if (existe) {
      throw new ConflictException(
        'Ya existe un arancel con ese número para esta unidad ejecutora',
      );
    }

    const detalle = this.arancelDetalleRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_created_relacion: { id: idUsuario },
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
    } = query;

    const camposOrdenamiento: Record<string, string> = {
      _created_at: '_created_at',
      nro_arancel: 'nro_arancel',
      descripcion: 'descripcion',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const where: FindOptionsWhere<ArancelDetalle> = {
      _deleted_at: IsNull(),
    };

    if (status && status !== 'TODOS') {
      where.estado = status;
    } else if (!status) {
      where.estado = 'ACTIVO';
    }

    if (search) {
      Object.assign(where, [
        {
          ...where,
          nro_arancel: ILike(`%${search}%`),
        },
        {
          ...where,
          descripcion: ILike(`%${search}%`),
        },
        {
          ...where,
          arancel_general: {
            nombre: ILike(`%${search}%`),
          },
        },
        {
          ...where,
          unidad_ejecutora: {
            nombre: ILike(`%${search}%`),
          },
        },
        {
          ...where,
          unidad_ejecutora: {
            codigo: ILike(`%${search}%`),
          },
        },
      ]);
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] =
        await this.arancelDetalleRepository.findAndCount({
          where,
          relations: {
            arancel_general: true,
            unidad_ejecutora: true,
            _user_created_relacion: true,
            _user_update_relacion: true,
            _user_delete_relacion: true,
          },
          order: {
            [campoOrdenamiento]: sortOrder,
          },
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

    const arancelGeneralId =
      dto.arancel_general_id ?? detalle.arancel_general_id;

    const unidadEjecutoraId =
      dto.unidad_ejecutora_id ?? detalle.unidad_ejecutora_id;

    const nroArancel = dto.nro_arancel ?? detalle.nro_arancel;

    const duplicado = await this.arancelDetalleRepository.findOne({
      where: {
        arancel_general_id: arancelGeneralId,
        unidad_ejecutora_id: unidadEjecutoraId,
        nro_arancel: nroArancel,
        id: Not(id),
        _deleted_at: IsNull(),
      },
    });

    if (duplicado) {
      throw new ConflictException(
        'Ya existe otro arancel con ese número para esta unidad ejecutora',
      );
    }

    Object.assign(detalle, dto);

    detalle._user_update = idUsuario;
    detalle._user_update_relacion = { username: idUsuario } as Usuario;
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
        _deleted_at: IsNull(),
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
      detalle._user_delete_relacion = { id: idUsuario } as Usuario;
      detalle._deleted_at = new Date();
    } else {
      detalle._user_delete = null;
      detalle._user_delete_relacion = null;
      detalle._deleted_at = null;

      detalle._user_update = idUsuario;
      detalle._user_update_relacion = { id: idUsuario } as Usuario;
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
}
