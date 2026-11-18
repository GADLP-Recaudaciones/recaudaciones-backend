import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { RequisitoTributario } from './entities/requisito-tributario.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';
import { CreateRequisitoTributarioDto } from './dto/create-requisito-tributario.dto';
import { UpdateRequisitoTributarioDto } from './dto/update-requisito-tributario.dto';
import { QueryRequisitoTributarioDto } from './dto/query-requisito-tributario.dto';
import {
  RequisitoTributarioCreateResponse,
  RequisitoTributarioMessageResponse,
  RequisitoTributarioResponse,
} from './interface/requisito-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-requisito-tributario.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Requisito Tributario
 * Archivo: requisito-tributario.service.ts
 * Descripción:
 * Lógica de negocio para gestionar requisitos tributarios.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class RequisitoTributarioService {
  private readonly logger = new Logger(RequisitoTributarioService.name);

  constructor(
    @InjectRepository(RequisitoTributario)
    private readonly requisitoTributarioRepository: Repository<RequisitoTributario>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
    @InjectRepository(Requisito)
    private readonly requisitoRepository: Repository<Requisito>,
  ) {}

  async crear(
    dto: CreateRequisitoTributarioDto,
    idUsuario: string,
  ): Promise<RequisitoTributarioCreateResponse> {
    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    const requisito = await this.requisitoRepository.findOne({
      where: { id: dto.requisito_id },
    });
    if (!requisito) {
      throw new BadRequestException(
        'No existe el requisito del catálogo indicado.',
      );
    }

    const existente = await this.requisitoTributarioRepository.findOne({
      where: {
        subtipo_tramite_id: dto.subtipo_tramite_id,
        requisito_id: dto.requisito_id,
      },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe ese requisito asignado al subtipo de trámite.',
      );
    }

    const entidad = this.requisitoTributarioRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.requisitoTributarioRepository.save(entidad);
      return {
        message: 'Requisito tributario registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese requisito asignado al subtipo de trámite.',
        );
      }
      this.logger.error(
        `Error al crear requisito tributario. Subtipo: ${dto.subtipo_tramite_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryRequisitoTributarioDto,
  ): Promise<PaginatedResponse<RequisitoTributarioResponse>> {
    const {
      page = 1,
      limit = 10,
      //search,
      subtipo_tramite_id,
      requisito_id,
      obligatorio,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof RequisitoTributario> = {
      createdAt: 'createdAt',
      orden: 'orden',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'orden';

    const filtros: FindOptionsWhere<RequisitoTributario> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (subtipo_tramite_id) {
      filtros.subtipo_tramite_id = subtipo_tramite_id;
    }

    if (requisito_id) {
      filtros.requisito_id = requisito_id;
    }

    if (obligatorio !== undefined) {
      filtros.obligatorio = obligatorio;
    }

    try {
      const [entidades, total] =
        await this.requisitoTributarioRepository.findAndCount({
          where: filtros,
          relations: {
            subtipo_tramite: true,
            requisito: true,
            usuario_creador: true,
            usuario_actualizador: true,
          },
          order: { [campoOrdenamiento]: sortOrder ?? 'ASC' },
          skip: (page - 1) * limit,
          take: limit,
        });

      const totalPages = Math.ceil(total / limit);

      return {
        items: entidades.map((e) => mapearRespuesta(e)),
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
        `Error al listar requisitos tributarios. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  /**
   * Obtiene los requisitos tributarios de un subtipo de trámite,
   * ordenados según el campo orden.
   */
  async listarPorSubtipo(
    subtipo_tramite_id: string,
  ): Promise<RequisitoTributarioResponse[]> {
    const subtipo = await this.subtipoRepository.findOne({
      where: { id: subtipo_tramite_id },
    });

    if (!subtipo) {
      throw new NotFoundException('No existe el subtipo de trámite indicado.');
    }

    const entidades = await this.requisitoTributarioRepository.find({
      where: {
        subtipo_tramite_id,
        estado: 'ACTIVO',
      },
      relations: {
        subtipo_tramite: true,
        requisito: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
      order: {
        orden: 'ASC',
      },
    });

    return entidades.map((entidad) => mapearRespuesta(entidad));
  }

  async buscarPorId(id: string): Promise<RequisitoTributarioResponse> {
    const entidad = await this.requisitoTributarioRepository.findOne({
      where: { id },
      relations: {
        subtipo_tramite: true,
        requisito: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito tributario solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateRequisitoTributarioDto,
    idUsuario: string,
  ): Promise<RequisitoTributarioMessageResponse> {
    const entidad = await this.requisitoTributarioRepository.findOne({
      where: { id },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito tributario solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un requisito tributario inactivo.',
      );
    }

    if (
      dto.subtipo_tramite_id &&
      dto.subtipo_tramite_id !== entidad.subtipo_tramite_id
    ) {
      const subtipo = await this.subtipoRepository.findOne({
        where: { id: dto.subtipo_tramite_id },
      });
      if (!subtipo) {
        throw new BadRequestException(
          'No existe el subtipo de trámite indicado.',
        );
      }
    }

    if (dto.requisito_id && dto.requisito_id !== entidad.requisito_id) {
      const requisito = await this.requisitoRepository.findOne({
        where: { id: dto.requisito_id },
      });
      if (!requisito) {
        throw new BadRequestException(
          'No existe el requisito del catálogo indicado.',
        );
      }
    }

    const subtipoNuevo = dto.subtipo_tramite_id ?? entidad.subtipo_tramite_id;
    const requisitoNuevo = dto.requisito_id ?? entidad.requisito_id;
    if (
      subtipoNuevo !== entidad.subtipo_tramite_id ||
      requisitoNuevo !== entidad.requisito_id
    ) {
      const existente = await this.requisitoTributarioRepository.findOne({
        where: {
          subtipo_tramite_id: subtipoNuevo,
          requisito_id: requisitoNuevo,
        },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException(
          'Ya existe ese requisito asignado al subtipo de trámite.',
        );
      }
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.requisitoTributarioRepository.save(entidad);
      return {
        message: 'Requisito tributario actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese requisito asignado al subtipo de trámite.',
        );
      }
      this.logger.error(
        `Error al actualizar requisito tributario. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<RequisitoTributarioMessageResponse> {
    const entidad = await this.requisitoTributarioRepository.findOne({
      where: { id },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito tributario solicitado.',
      );
    }

    const nuevoEstado = entidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    entidad.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      entidad.deletedAt = new Date();
      entidad._user_delete = idUsuario;
      entidad.usuario_eliminador = { id: idUsuario } as Usuario;
    } else {
      entidad.deletedAt = null;
      entidad._user_delete = null;
      entidad.usuario_eliminador = null;
    }

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.requisitoTributarioRepository.save(entidad);

    return {
      message: `Requisito tributario ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
