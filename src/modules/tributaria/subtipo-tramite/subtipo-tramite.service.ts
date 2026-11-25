import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { SubtipoTramite } from './entities/subtipo-tramite.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import { CreateSubtipoTramiteDto } from './dto/create-subtipo-tramite.dto';
import { UpdateSubtipoTramiteDto } from './dto/update-subtipo-tramite.dto';
import { QuerySubtipoTramiteDto } from './dto/query-subtipo-tramite.dto';
import {
  SubtipoTramiteCreateResponse,
  SubtipoTramiteMessageResponse,
  SubtipoTramiteResponse,
} from './interface/subtipo-tramite-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-subtipo-tramite.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Subtipo de Trámite
 * Archivo: subtipo-tramite.service.ts
 * Descripción:
 * Lógica de negocio para gestionar subtipos de trámite.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class SubtipoTramiteService {
  private readonly logger = new Logger(SubtipoTramiteService.name);

  constructor(
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
    @InjectRepository(TipoTramite)
    private readonly tipoTramiteRepository: Repository<TipoTramite>,
  ) {}

  async crear(
    dto: CreateSubtipoTramiteDto,
    idUsuario: string,
  ): Promise<SubtipoTramiteCreateResponse> {
    const tipoTramite = await this.tipoTramiteRepository.findOne({
      where: { id: dto.tipo_tramite_id },
    });
    if (!tipoTramite || tipoTramite.grupo !== 'TRIBUTARIO') {
      throw new BadRequestException(
        'Seleccione un tipo de trámite del grupo Tributaria.',
      );
    }

    const existente = await this.subtipoRepository.findOne({
      where: {
        tipo_tramite_id: dto.tipo_tramite_id,
        nombre: dto.nombre.trim(),
      },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe ese subtipo para el tipo de trámite indicado.',
      );
    }

    const entidad = this.subtipoRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.subtipoRepository.save(entidad);
      return {
        message: 'Subtipo de trámite registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un subtipo con ese código para el tipo de trámite indicado.',
        );
      }
      this.logger.error(
        `Error al crear subtipo. Nombre: ${dto.nombre}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QuerySubtipoTramiteDto,
  ): Promise<PaginatedResponse<SubtipoTramiteResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      tipo_tramite_id,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof SubtipoTramite> = {
      createdAt: 'createdAt',
      nombre: 'nombre',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<SubtipoTramite> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (tipo_tramite_id) {
      filtros.tipo_tramite_id = tipo_tramite_id;
    }

    const condiciones: FindOptionsWhere<SubtipoTramite>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);
      condiciones.push({ ...filtros, nombre: busqueda });
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.subtipoRepository.findAndCount({
        where: condiciones,
        relations: {
          tipo_tramite: true,
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: { [campoOrdenamiento]: sortOrder ?? 'DESC' },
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
        `Error al listar subtipos. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<SubtipoTramiteResponse> {
    const entidad = await this.subtipoRepository.findOne({
      where: { id },
      relations: {
        tipo_tramite: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el subtipo de trámite solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateSubtipoTramiteDto,
    idUsuario: string,
  ): Promise<SubtipoTramiteMessageResponse> {
    const entidad = await this.subtipoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el subtipo de trámite solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un subtipo de trámite inactivo.',
      );
    }

    if (
      dto.tipo_tramite_id &&
      dto.tipo_tramite_id !== entidad.tipo_tramite_id
    ) {
      const tipoTramite = await this.tipoTramiteRepository.findOne({
        where: { id: dto.tipo_tramite_id },
      });
      if (!tipoTramite || tipoTramite.grupo !== 'TRIBUTARIO') {
        throw new BadRequestException(
          'Seleccione un tipo de trámite del grupo Tributaria.',
        );
      }
    }

    const tipoNuevo = dto.tipo_tramite_id ?? entidad.tipo_tramite_id;
    const nombreNuevo = dto.nombre?.trim() ?? entidad.nombre;
    if (
      nombreNuevo !== entidad.nombre ||
      tipoNuevo !== entidad.tipo_tramite_id
    ) {
      const existente = await this.subtipoRepository.findOne({
        where: { tipo_tramite_id: tipoNuevo, nombre: nombreNuevo },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException(
          'Ya existe ese subtipo para el tipo de trámite indicado.',
        );
      }
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.subtipoRepository.save(entidad);
      return {
        message: 'Subtipo de trámite actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese subtipo para el tipo de trámite indicado.',
        );
      }
      this.logger.error(
        `Error al actualizar subtipo. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<SubtipoTramiteMessageResponse> {
    const entidad = await this.subtipoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el subtipo de trámite solicitado.',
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

    await this.subtipoRepository.save(entidad);

    return {
      message: `Subtipo de trámite ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
