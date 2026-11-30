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

import { randomUUID } from 'crypto';

import { UnidadEjecutora } from './entities/unidad-ejecutora.entity';
import { TipoArancel } from '../tipo-arancel/entities/tipo-arancel.entity';

import { CreateUnidadEjecutoraDto } from './dto/create-unidad-ejecutora.dto';
import { UpdateUnidadEjecutoraDto } from './dto/update-unidad-ejecutora.dto';
import { QueryUnidadEjecutoraDto } from './dto/query-unidad-ejecutora.dto';

import {
  UnidadEjecutoraResponse,
  UnidadEjecutoraMessageResponse,
} from './interfaces/unidad-ejecutora-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-unidad-ejecutora.util';
import { UnidadOrganizacional } from 'src/modules/seguridad/unidad-organizacional/entities/unidad-organizacional.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Injectable()
export class UnidadEjecutoraService {
  private readonly logger = new Logger(UnidadEjecutoraService.name);

  constructor(
    @InjectRepository(UnidadEjecutora)
    private readonly unidadRepository: Repository<UnidadEjecutora>,

    @InjectRepository(TipoArancel)
    private readonly tipoArancelRepository: Repository<TipoArancel>,

    @InjectRepository(UnidadOrganizacional)
    private readonly unidadOrganizacionalRepository: Repository<UnidadOrganizacional>,
  ) {}

  async crear(
    dto: CreateUnidadEjecutoraDto,
    idUsuario: string,
  ): Promise<UnidadEjecutoraMessageResponse> {
    const unidadOrganizacional =
      await this.unidadOrganizacionalRepository.findOne({
        where: {
          id: dto.unidad_organizacional_id,
        },
      });

    if (!unidadOrganizacional) {
      throw new NotFoundException(
        'No existe la unidad organizacional indicada',
      );
    }
    const tipoArancel = await this.tipoArancelRepository.findOne({
      where: {
        id: dto.tipo_arancel_id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!tipoArancel) {
      throw new NotFoundException(
        'No existe un tipo de arancel activo con ese identificador',
      );
    }

    const existe = await this.unidadRepository.findOne({
      where: {
        codigo: dto.codigo,
      },
    });

    if (existe) {
      throw new ConflictException(
        'Ya existe una unidad ejecutora con ese código',
      );
    }

    const unidad = this.unidadRepository.create({
      id: randomUUID(),
      tipo_arancel_id: dto.tipo_arancel_id,
      unidad_organizacional_id: dto.unidad_organizacional_id,
      nombre: dto.nombre,
      codigo: dto.codigo,
      estado: 'ACTIVO',
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_created_relacion: { id: idUsuario } as Usuario,
      _user_update: null,
      _user_delete: null,
    });

    try {
      await this.unidadRepository.save(unidad);

      return {
        message: 'Unidad ejecutora registrada correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una unidad ejecutora con ese código',
        );
      }

      this.logger.error(
        `Error al crear unidad ejecutora. Código: ${dto.codigo}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la unidad ejecutora',
      );
    }
  }

  async listar(
    query: QueryUnidadEjecutoraDto,
  ): Promise<PaginatedResponse<UnidadEjecutoraResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
      sortOrder = 'DESC',
      search,
      status = 'ACTIVO',
    } = query;

    // CAMPOS PERMITIDOS PARA ORDENAMIENTO
    const camposOrdenamiento: Record<string, keyof UnidadEjecutora> = {
      _created_at: '_created_at',
      nombre: 'nombre',
      codigo: 'codigo',
      estado: 'estado',
      _updated_at: '_updated_at',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const skip = (page - 1) * limit;

    try {
      // CONDICIONES BASE
      const condicionesBase: FindOptionsWhere<UnidadEjecutora> = {};

      // FILTRO POR ESTADO
      if (status === 'ACTIVO') {
        condicionesBase.estado = 'ACTIVO';
        condicionesBase._deleted_at = IsNull();
      } else if (status === 'INACTIVO') {
        condicionesBase.estado = 'INACTIVO';
      } else if (status === 'TODOS') {
        // No se aplica filtro de estado.
      }

      // NUEVO: filtros por unidad organizacional y tipo de arancel.
      if (query.unidad_organizacional_id) {
        condicionesBase.unidad_organizacional_id =
          query.unidad_organizacional_id;
      }
      if (query.tipo_arancel_id) {
        condicionesBase.tipo_arancel_id = query.tipo_arancel_id;
      }

      // BÚSQUEDA GENERAL
      let where:
        FindOptionsWhere<UnidadEjecutora> | FindOptionsWhere<UnidadEjecutora>[];

      if (search?.trim()) {
        where = [
          {
            ...condicionesBase,
            nombre: ILike(`%${search.trim()}%`),
          },
          {
            ...condicionesBase,
            codigo: ILike(`%${search.trim()}%`),
          },
        ];
      } else {
        where = condicionesBase;
      }

      // CONSULTA ORM
      const [registros, total] = await this.unidadRepository.findAndCount({
        where,
        relations: {
          tipo_arancel: true,
          unidad_organizacional: true,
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
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Error al listar unidades ejecutoras. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener las unidades ejecutoras',
      );
    }
  }

  async buscarPorId(id: string): Promise<UnidadEjecutoraResponse> {
    const unidad = await this.unidadRepository.findOne({
      where: { id },
      relations: {
        tipo_arancel: true,
        unidad_organizacional: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
    });

    if (!unidad) {
      throw new NotFoundException(
        'No existe una unidad ejecutora con ese identificador',
      );
    }

    return mapearRespuesta(unidad);
  }

  async actualizar(
    id: string,
    dto: UpdateUnidadEjecutoraDto,
    idUsuario: string,
  ): Promise<UnidadEjecutoraMessageResponse> {
    const unidad = await this.unidadRepository.findOne({
      where: { id },
    });

    if (!unidad) {
      throw new NotFoundException(
        'No existe una unidad ejecutora con ese identificador',
      );
    }

    if (unidad.estado !== 'ACTIVO' || unidad._deleted_at) {
      throw new ConflictException(
        'No se puede actualizar una unidad ejecutora inactiva',
      );
    }

    if (dto.tipo_arancel_id) {
      const tipoArancel = await this.tipoArancelRepository.findOne({
        where: {
          id: dto.tipo_arancel_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      });

      if (!tipoArancel) {
        throw new NotFoundException(
          'No existe un tipo de arancel activo con ese identificador',
        );
      }

      unidad.tipo_arancel_id = dto.tipo_arancel_id;
    }

    if (dto.unidad_organizacional_id) {
      const unidadOrganizacional =
        await this.unidadOrganizacionalRepository.findOne({
          where: {
            id: dto.unidad_organizacional_id,
          },
        });

      if (!unidadOrganizacional) {
        throw new NotFoundException(
          'No existe la unidad organizacional indicada',
        );
      }

      unidad.unidad_organizacional_id = dto.unidad_organizacional_id;
    }

    if (dto.codigo && dto.codigo !== unidad.codigo) {
      const codigoDuplicado = await this.unidadRepository.findOne({
        where: {
          codigo: dto.codigo,
        },
      });

      if (codigoDuplicado) {
        throw new ConflictException(
          'Ya existe otra unidad ejecutora con ese código',
        );
      }
    }

    Object.assign(unidad, {
      nombre: dto.nombre ?? unidad.nombre,
      codigo: dto.codigo ?? unidad.codigo,
    });

    unidad._user_update = idUsuario;
    unidad._user_update_relacion = { id: idUsuario } as Usuario;
    unidad._updated_at = new Date();

    try {
      await this.unidadRepository.save(unidad);

      return {
        message: 'Unidad ejecutora actualizada correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe otra unidad ejecutora con ese código',
        );
      }

      this.logger.error(
        `Error al actualizar unidad ejecutora. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar la unidad ejecutora',
      );
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<UnidadEjecutoraMessageResponse> {
    const unidad = await this.unidadRepository.findOne({
      where: { id },
    });

    if (!unidad) {
      throw new NotFoundException(
        'No existe una unidad ejecutora con ese identificador',
      );
    }

    const nuevoEstado = unidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    unidad.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      unidad._user_delete = idUsuario;
      unidad._user_delete_relacion = { id: idUsuario } as Usuario;
      unidad._deleted_at = new Date();

      unidad._user_update = null;
      unidad._user_update_relacion = null;
      unidad._updated_at = null;
    } else {
      unidad._user_update = idUsuario;
      unidad._user_update_relacion = { id: idUsuario } as Usuario;
      unidad._updated_at = new Date();

      unidad._user_delete = null;
      unidad._user_delete_relacion = null;
      unidad._deleted_at = null;
    }

    try {
      await this.unidadRepository.save(unidad);

      return {
        message: `Unidad ejecutora ${nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de unidad ejecutora. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado de la unidad ejecutora',
      );
    }
  }

  // ==========================================================
  // ENDPOINTS ADICIONALES (Escenario B)
  // ==========================================================

  /**
   * Devuelve las unidades ejecutoras activas de una unidad organizacional
   * específica. Pensado para el paso 2 del wizard VUT (seleccionar unidad ejecutora).
   */
  async listarPorUnidad(
    unidadOrganizacionalId: string,
  ): Promise<UnidadEjecutoraResponse[]> {
    const existe = await this.unidadOrganizacionalRepository.findOne({
      where: { id: unidadOrganizacionalId, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!existe) {
      throw new NotFoundException(
        'No existe una unidad organizacional activa con ese identificador',
      );
    }

    const registros = await this.unidadRepository.find({
      where: {
        unidad_organizacional_id: unidadOrganizacionalId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
      relations: {
        tipo_arancel: true,
        unidad_organizacional: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
      order: { nombre: 'ASC' },
    });

    return registros.map(mapearRespuesta);
  }

  /**
   * Devuelve la lista plana de todas las unidades ejecutoras activas
   * sin paginar. Pensado para poblar selects.
   */
  async listarActivas(): Promise<UnidadEjecutoraResponse[]> {
    const registros = await this.unidadRepository.find({
      where: { estado: 'ACTIVO', _deleted_at: IsNull() },
      relations: {
        tipo_arancel: true,
        unidad_organizacional: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
      order: { nombre: 'ASC' },
    });

    return registros.map(mapearRespuesta);
  }
}