import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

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

@Injectable()
export class UnidadEjecutoraService {
  private readonly logger = new Logger(UnidadEjecutoraService.name);

  constructor(
    @InjectRepository(UnidadEjecutora)
    private readonly unidadRepository: Repository<UnidadEjecutora>,

    @InjectRepository(TipoArancel)
    private readonly tipoArancelRepository: Repository<TipoArancel>,
  ) {}

  async crear(
    dto: CreateUnidadEjecutoraDto,
    idUsuario: string,
  ): Promise<UnidadEjecutoraMessageResponse> {
    const tipoArancel = await this.tipoArancelRepository.findOne({
      where: {
        id: dto.tipo_arancel_id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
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
      nombre: dto.nombre,
      codigo: dto.codigo,
      estado: 'ACTIVO',
      createdAt: new Date(),
      updatedAt: null,
      deletedAt: null,
      usuario_creador: { id: idUsuario },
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
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      search,
      status,
    } = query;

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'createdAt',
      nombre: 'nombre',
      codigo: 'codigo',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const queryBuilder = this.unidadRepository
      .createQueryBuilder('unidad')
      .leftJoinAndSelect('unidad.tipo_arancel', 'tipo_arancel')
      .leftJoinAndSelect('unidad.usuario_creador', 'usuario_creador')
      .leftJoinAndSelect('unidad.usuario_actualizador', 'usuario_actualizador');

    if (status && status !== 'TODOS') {
      queryBuilder.andWhere('unidad.estado = :status', { status });
    } else if (!status) {
      queryBuilder.andWhere("unidad.estado = 'ACTIVO'");
    }

    if (search) {
      queryBuilder.andWhere(
        '(LOWER(unidad.nombre) LIKE LOWER(:search) OR LOWER(unidad.codigo) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await queryBuilder
        .orderBy(`unidad.${campoOrdenamiento}`, sortOrder)
        .skip(skip)
        .take(limit)
        .getManyAndCount();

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
        'Error al listar unidades ejecutoras',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  async buscarPorId(id: string): Promise<UnidadEjecutoraResponse> {
    const unidad = await this.unidadRepository.findOne({
      where: { id },
      relations: {
        tipo_arancel: true,
        usuario_creador: true,
        usuario_actualizador: true,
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

    if (unidad.estado !== 'ACTIVO' || unidad.deletedAt) {
      throw new ConflictException(
        'No se puede actualizar una unidad ejecutora inactiva',
      );
    }

    if (dto.tipo_arancel_id) {
      const tipoArancel = await this.tipoArancelRepository.findOne({
        where: {
          id: dto.tipo_arancel_id,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
      });

      if (!tipoArancel) {
        throw new NotFoundException(
          'No existe un tipo de arancel activo con ese identificador',
        );
      }

      unidad.tipo_arancel_id = dto.tipo_arancel_id;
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

    unidad.usuario_actualizador_id = idUsuario;
    unidad.updatedAt = new Date();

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
      unidad.usuario_eliminador_id = idUsuario;
      unidad.deletedAt = new Date();
      unidad.usuario_actualizador_id = null;
      unidad.updatedAt = null;
    } else {
      unidad.usuario_actualizador_id = idUsuario;
      unidad.updatedAt = new Date();
      unidad.usuario_eliminador_id = null;
      unidad.deletedAt = null;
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
}
