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

  /** Compatibilidad para los procesos de trámites que consultan el detalle vigente. */
  async obtenerArancelDetalleActivo(id: string): Promise<ArancelDetalle> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: { id, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: { unidad_ejecutora: true },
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
        deletedAt: IsNull(),
      },
      relations: { unidad_ejecutora: true },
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
      estado: 'ACTIVO',
      usuario_creador: { id: idUsuario },
      createdAt: new Date(),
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

  async listar(
    query: QueryArancelDetalleDto,
  ): Promise<PaginatedResponse<ArancelDetalleResponse>> {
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

    const queryBuilder = this.arancelDetalleRepository
      .createQueryBuilder('detalle')
      .leftJoinAndSelect('detalle.arancel_general', 'arancelGeneral')
      .leftJoinAndSelect('detalle.unidad_ejecutora', 'unidadEjecutora')
      .leftJoinAndSelect('detalle.usuario_creador', 'usuarioCreador')
      .leftJoinAndSelect('detalle.usuario_actualizador', 'usuarioActualizador');

    if (status && status !== 'TODOS') {
      queryBuilder.andWhere('detalle.estado = :status', { status });
    } else if (!status) {
      queryBuilder.andWhere('detalle.estado = :status', {
        status: 'ACTIVO',
      });
    }

    queryBuilder.andWhere('detalle.deletedAt IS NULL');

    if (search) {
      queryBuilder.andWhere(
        `(
          detalle.nro_arancel ILIKE :search
          OR detalle.descripcion ILIKE :search
          OR arancelGeneral.nombre ILIKE :search
          OR unidadEjecutora.nombre ILIKE :search
          OR unidadEjecutora.codigo ILIKE :search
        )`,
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await queryBuilder
        .orderBy(`detalle.${campoOrdenamiento}`, sortOrder)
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
        `Error al listar aranceles detalle. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  async buscarPorId(id: string): Promise<ArancelDetalleResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
      relations: {
        arancel_general: true,
        unidad_ejecutora: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    return mapearRespuesta(detalle);
  }

  async actualizar(
    id: string,
    dto: UpdateArancelDetalleDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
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

    Object.assign(detalle, dto);

    detalle.usuario_actualizador = { id: idUsuario } as Usuario;
    detalle.updatedAt = new Date();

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

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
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
      detalle.usuario_eliminador = { id: idUsuario } as Usuario;
      detalle.deletedAt = new Date();
      detalle.usuario_actualizador = null;
      detalle.updatedAt = null;
    } else {
      detalle.usuario_actualizador = { id: idUsuario } as Usuario;
      detalle.updatedAt = new Date();
      detalle.usuario_eliminador = null;
      detalle.deletedAt = null;
    }

    try {
      await this.arancelDetalleRepository.save(detalle);

      return {
        message: `Arancel detalle ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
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
