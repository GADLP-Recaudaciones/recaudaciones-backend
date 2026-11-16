import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { Alicuota } from './entities/alicuota.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CreateAlicuotaDto } from './dto/create-alicuota.dto';
import { UpdateAlicuotaDto } from './dto/update-alicuota.dto';
import { QueryAlicuotaDto } from './dto/query-alicuota.dto';
import {
  AlicuotaCreateResponse,
  AlicuotaMessageResponse,
  AlicuotaResponse,
} from './interface/alicuota-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-alicuota.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Alícuota
 * Archivo: alicuota.service.ts
 * Descripción:
 * Lógica de negocio para gestionar alícuotas.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class AlicuotaService {
  private readonly logger = new Logger(AlicuotaService.name);

  constructor(
    @InjectRepository(Alicuota)
    private readonly alicuotaRepository: Repository<Alicuota>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
  ) {}

  async crear(
    dto: CreateAlicuotaDto,
    idUsuario: string,
  ): Promise<AlicuotaCreateResponse> {
    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    if (dto.vigente_hasta && dto.vigente_hasta < dto.vigente_desde) {
      throw new BadRequestException(
        'La fecha vigente_hasta no puede ser anterior a vigente_desde.',
      );
    }

    const existente = await this.alicuotaRepository.findOne({
      where: {
        subtipo_tramite_id: dto.subtipo_tramite_id,
        parentesco: dto.parentesco,
      },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe una alícuota para ese parentesco y subtipo de trámite.',
      );
    }

    const entidad = this.alicuotaRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.alicuotaRepository.save(entidad);
      return {
        message: 'Alícuota registrada correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una alícuota para ese parentesco y subtipo de trámite.',
        );
      }
      this.logger.error(
        `Error al crear alícuota. Subtipo: ${dto.subtipo_tramite_id}, Parentesco: ${dto.parentesco}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryAlicuotaDto,
  ): Promise<PaginatedResponse<AlicuotaResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      subtipo_tramite_id,
      parentesco,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Alicuota> = {
      createdAt: 'createdAt',
      parentesco: 'parentesco',
      porcentaje: 'porcentaje',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Alicuota> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (subtipo_tramite_id) {
      filtros.subtipo_tramite_id = subtipo_tramite_id;
    }

    if (parentesco) {
      filtros.parentesco = parentesco;
    }

    const condiciones: FindOptionsWhere<Alicuota>[] = [];

    if (search?.trim()) {
      const busqueda = `%${search.trim()}%`;
      condiciones.push(
        { ...filtros, parentesco: busqueda },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.alicuotaRepository.findAndCount({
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
        `Error al listar alícuotas. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<AlicuotaResponse> {
    const entidad = await this.alicuotaRepository.findOne({
      where: { id },
      relations: {
        subtipo_tramite: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró la alícuota solicitada.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateAlicuotaDto,
    idUsuario: string,
  ): Promise<AlicuotaMessageResponse> {
    const entidad = await this.alicuotaRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró la alícuota solicitada.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar una alícuota inactiva.',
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

    const vigenteDesde = dto.vigente_desde ?? entidad.vigente_desde;
    const vigenteHasta = dto.vigente_hasta ?? entidad.vigente_hasta;
    if (vigenteHasta && vigenteHasta < vigenteDesde) {
      throw new BadRequestException(
        'La fecha vigente_hasta no puede ser anterior a vigente_desde.',
      );
    }

    const subtipoNuevo = dto.subtipo_tramite_id ?? entidad.subtipo_tramite_id;
    const parentescoNuevo = dto.parentesco ?? entidad.parentesco;
    if (
      subtipoNuevo !== entidad.subtipo_tramite_id ||
      parentescoNuevo !== entidad.parentesco
    ) {
      const existente = await this.alicuotaRepository.findOne({
        where: {
          subtipo_tramite_id: subtipoNuevo,
          parentesco: parentescoNuevo,
        },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException(
          'Ya existe una alícuota para ese parentesco y subtipo de trámite.',
        );
      }
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.alicuotaRepository.save(entidad);
      return {
        message: 'Alícuota actualizada correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una alícuota para ese parentesco y subtipo de trámite.',
        );
      }
      this.logger.error(
        `Error al actualizar alícuota. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<AlicuotaMessageResponse> {
    const entidad = await this.alicuotaRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró la alícuota solicitada.',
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

    await this.alicuotaRepository.save(entidad);

    return {
      message: `Alícuota ${
        nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
      } correctamente.`,
    };
  }
}