import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { TipoTramiteTributario } from './entities/tipo-tramite-tributario.entity';
import { CreateTipoTramiteTributarioDto } from './dto/create-tipo-tramite-tributario.dto';
import { UpdateTipoTramiteTributarioDto } from './dto/update-tipo-tramite-tributario.dto';
import { QueryTipoTramiteTributarioDto } from './dto/query-tipo-tramite-tributario.dto';
import {
  TipoTramiteTributarioCreateResponse,
  TipoTramiteTributarioMessageResponse,
  TipoTramiteTributarioResponse,
} from './interface/tipo-tramite-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-tipo-tramite-tributario.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Tipo de Trámite Tributario
 * Archivo: tipo-tramite-tributario.service.ts
 * Descripción:
 * Lógica de negocio para gestionar tipos de trámite tributario.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class TipoTramiteTributarioService {
  private readonly logger = new Logger(TipoTramiteTributarioService.name);

  constructor(
    @InjectRepository(TipoTramiteTributario)
    private readonly tipoTramiteRepository: Repository<TipoTramiteTributario>,
  ) {}

  /**
   * Registra un nuevo tipo de trámite tributario.
   */
  async crear(
    dto: CreateTipoTramiteTributarioDto,
    idUsuario: string,
  ): Promise<TipoTramiteTributarioCreateResponse> {
    const existente = await this.tipoTramiteRepository.findOne({
      where: { codigo: dto.codigo },
    });

    if (existente) {
      throw new ConflictException(
        'Ya existe un tipo de trámite tributario con ese código.',
      );
    }

    const entidad = this.tipoTramiteRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.tipoTramiteRepository.save(entidad);

      return {
        message: 'Tipo de trámite tributario registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un tipo de trámite tributario con ese código.',
        );
      }

      this.logger.error(
        `Error al crear tipo de trámite. Código: ${dto.codigo}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Lista los tipos de trámite tributario con filtros y paginación.
   */
  async listar(
    query: QueryTipoTramiteTributarioDto,
  ): Promise<PaginatedResponse<TipoTramiteTributarioResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      codigo,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof TipoTramiteTributario> = {
      createdAt: 'createdAt',
      codigo: 'codigo',
      nombre: 'nombre',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<TipoTramiteTributario> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (codigo) {
      filtros.codigo = codigo;
    }

    const condiciones: FindOptionsWhere<TipoTramiteTributario>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      condiciones.push(
        { ...filtros, codigo: busqueda },
        { ...filtros, nombre: busqueda },
        { ...filtros, grupo: busqueda },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.tipoTramiteRepository.findAndCount({
        where: condiciones,
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: { [campoOrdenamiento]: sortOrder ?? 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      });

      const totalPages = Math.ceil(total / limit);

      return {
        items: entidades.map((entidad) => mapearRespuesta(entidad)),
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
        `Error al listar tipos de trámite. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Busca un tipo de trámite tributario por su identificador.
   */
  async buscarPorId(id: string): Promise<TipoTramiteTributarioResponse> {
    const entidad = await this.tipoTramiteRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el tipo de trámite tributario solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  /**
   * Actualiza los datos de un tipo de trámite tributario.
   */
  async actualizar(
    id: string,
    dto: UpdateTipoTramiteTributarioDto,
    idUsuario: string,
  ): Promise<TipoTramiteTributarioMessageResponse> {
    const entidad = await this.tipoTramiteRepository.findOne({
      where: { id },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el tipo de trámite tributario solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un tipo de trámite inactivo.',
      );
    }

    if (dto.codigo && dto.codigo !== entidad.codigo) {
      const existente = await this.tipoTramiteRepository.findOne({
        where: { codigo: dto.codigo },
      });

      if (existente) {
        throw new ConflictException(
          'Ya existe un tipo de trámite tributario con ese código.',
        );
      }
    }

    Object.assign(entidad, dto);

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.tipoTramiteRepository.save(entidad);

      return {
        message: 'Tipo de trámite tributario actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un tipo de trámite tributario con ese código.',
        );
      }

      this.logger.error(
        `Error al actualizar tipo de trámite. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Activa o inactiva un tipo de trámite tributario.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<TipoTramiteTributarioMessageResponse> {
    const entidad = await this.tipoTramiteRepository.findOne({
      where: { id },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el tipo de trámite tributario solicitado.',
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

    await this.tipoTramiteRepository.save(entidad);

    return {
      message: `Tipo de trámite ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
