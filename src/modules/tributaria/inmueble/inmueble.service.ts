import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { Inmueble } from './entities/inmueble.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CreateInmuebleDto } from './dto/create-inmueble.dto';
import { UpdateInmuebleDto } from './dto/update-inmueble.dto';
import { QueryInmuebleDto } from './dto/query-inmueble.dto';
import {
  InmuebleCreateResponse,
  InmuebleMessageResponse,
  InmuebleResponse,
} from './interface/inmueble-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-inmueble.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: inmueble.service.ts
 * Descripción:
 * Lógica de negocio para gestionar inmuebles.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class InmuebleService {
  private readonly logger = new Logger(InmuebleService.name);

  constructor(
    @InjectRepository(Inmueble)
    private readonly inmuebleRepository: Repository<Inmueble>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
  ) {}

  async crear(
    dto: CreateInmuebleDto,
    idUsuario: string,
  ): Promise<InmuebleCreateResponse> {
    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    const entidad = this.inmuebleRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.inmuebleRepository.save(entidad);
      return {
        message: 'Inmueble registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un inmueble con esos datos.',
        );
      }
      this.logger.error(
        `Error al crear inmueble. Código catastral: ${dto.codigo_catastral ?? 'N/A'}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryInmuebleDto,
  ): Promise<PaginatedResponse<InmuebleResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      subtipo_tramite_id,
      codigo_catastral,
      gestion,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Inmueble> = {
      createdAt: 'createdAt',
      direccion: 'direccion',
      gestion: 'gestion',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Inmueble> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (subtipo_tramite_id) {
      filtros.subtipo_tramite_id = subtipo_tramite_id;
    }

    if (codigo_catastral) {
      filtros.codigo_catastral = codigo_catastral;
    }

    if (gestion) {
      filtros.gestion = gestion;
    }

    const condiciones: FindOptionsWhere<Inmueble>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);
      condiciones.push(
        { ...filtros, direccion: busqueda },
        { ...filtros, localidad: busqueda },
        { ...filtros, codigo_catastral: busqueda },
        { ...filtros, folio_real: busqueda },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.inmuebleRepository.findAndCount({
        where: condiciones,
        relations: {
          subtipo_tramite: true,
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
        `Error al listar inmuebles. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<InmuebleResponse> {
    const entidad = await this.inmuebleRepository.findOne({
      where: { id },
      relations: {
        subtipo_tramite: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el inmueble solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateInmuebleDto,
    idUsuario: string,
  ): Promise<InmuebleMessageResponse> {
    const entidad = await this.inmuebleRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el inmueble solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un inmueble inactivo.',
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

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.inmuebleRepository.save(entidad);
      return {
        message: 'Inmueble actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un inmueble con esos datos.',
        );
      }
      this.logger.error(
        `Error al actualizar inmueble. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<InmuebleMessageResponse> {
    const entidad = await this.inmuebleRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el inmueble solicitado.',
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

    await this.inmuebleRepository.save(entidad);

    return {
      message: `Inmueble ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}