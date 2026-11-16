import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  And,
  FindOptionsWhere,
  ILike,
  Repository,
} from 'typeorm';

import { SubtipoTramite } from './entities/subtipo-tramite.entity';
import { TipoTramiteTributario } from '../tipo-tramite-tributario/entities/tipo-tramite-tributario.entity';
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
    @InjectRepository(TipoTramiteTributario)
    private readonly tipoTramiteRepository: Repository<TipoTramiteTributario>,
  ) {}

  async crear(
    dto: CreateSubtipoTramiteDto,
    idUsuario: string,
  ): Promise<SubtipoTramiteCreateResponse> {
    const tipoTramite = await this.tipoTramiteRepository.findOne({
      where: { id: dto.tipo_tramite_id },
    });
    if (!tipoTramite) {
      throw new BadRequestException(
        'No existe el tipo de trámite tributario indicado.',
      );
    }

    const existente = await this.subtipoRepository.findOne({
      where: {
        tipo_tramite_id: dto.tipo_tramite_id,
        codigo: dto.codigo,
      },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe un subtipo con ese código para el tipo de trámite indicado.',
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
        `Error al crear subtipo. Código: ${dto.codigo}`,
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
      codigo,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof SubtipoTramite> = {
      createdAt: 'createdAt',
      codigo: 'codigo',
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

    if (codigo) {
      filtros.codigo = codigo;
    }

    const condiciones: FindOptionsWhere<SubtipoTramite>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);
      condiciones.push(
        { ...filtros, codigo: busqueda },
        { ...filtros, nombre: busqueda },
      );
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

    if (dto.tipo_tramite_id && dto.tipo_tramite_id !== entidad.tipo_tramite_id) {
      const tipoTramite = await this.tipoTramiteRepository.findOne({
        where: { id: dto.tipo_tramite_id },
      });
      if (!tipoTramite) {
        throw new BadRequestException(
          'No existe el tipo de trámite tributario indicado.',
        );
      }
    }

    const codigoNuevo = dto.codigo ?? entidad.codigo;
    const tipoNuevo = dto.tipo_tramite_id ?? entidad.tipo_tramite_id;
    if (codigoNuevo !== entidad.codigo || tipoNuevo !== entidad.tipo_tramite_id) {
      const existente = await this.subtipoRepository.findOne({
        where: { tipo_tramite_id: tipoNuevo, codigo: codigoNuevo },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException(
          'Ya existe un subtipo con ese código para el tipo de trámite indicado.',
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
          'Ya existe un subtipo con ese código para el tipo de trámite indicado.',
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