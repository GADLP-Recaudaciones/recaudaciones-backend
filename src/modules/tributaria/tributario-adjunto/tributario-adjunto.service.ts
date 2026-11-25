import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { TributarioAdjunto } from './entities/tributario-adjunto.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { RequisitoTransmision } from '../requisito-transmision/entities/requisito-transmision.entity';
import { CreateTributarioAdjuntoDto } from './dto/create-tributario-adjunto.dto';
import { UpdateTributarioAdjuntoDto } from './dto/update-tributario-adjunto.dto';
import { QueryTributarioAdjuntoDto } from './dto/query-tributario-adjunto.dto';
import {
  TributarioAdjuntoCreateResponse,
  TributarioAdjuntoMessageResponse,
  TributarioAdjuntoResponse,
} from './interface/tributario-adjunto-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { mapearRespuesta } from './util/map-response-tributario-adjunto.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Adjunto
 * Archivo: tributario-adjunto.service.ts
 * Descripción:
 * Lógica de negocio para gestionar adjuntos de transmisiones.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class TributarioAdjuntoService {
  private readonly logger = new Logger(TributarioAdjuntoService.name);

  constructor(
    @InjectRepository(TributarioAdjunto)
    private readonly adjuntoRepository: Repository<TributarioAdjunto>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(RequisitoTransmision)
    private readonly requisitoEntregadoRepository: Repository<RequisitoTransmision>,
  ) {}

  async crear(
    dto: CreateTributarioAdjuntoDto,
    idUsuario: string,
  ): Promise<TributarioAdjuntoCreateResponse> {
    const requisitoEntregado = dto.requisito_entregado_id
      ? await this.requisitoEntregadoRepository.findOne({
          where: { id: dto.requisito_entregado_id, estado: 'ACTIVO' },
        })
      : null;
    if (dto.requisito_entregado_id && !requisitoEntregado) {
      throw new BadRequestException(
        'No existe el requisito entregado indicado.',
      );
    }

    const transmisionId =
      dto.transmision_id ?? requisitoEntregado?.transmision_id;
    if (!transmisionId) {
      throw new BadRequestException(
        'Indique el requisito entregado al que pertenece el archivo.',
      );
    }
    if (
      requisitoEntregado &&
      requisitoEntregado.transmision_id !== transmisionId
    ) {
      throw new BadRequestException(
        'El archivo debe asociarse a un requisito de la misma liquidación.',
      );
    }

    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId },
    });
    if (!transmision) {
      throw new BadRequestException('No existe la transmisión indicada.');
    }

    const entidad = this.adjuntoRepository.create({
      ...dto,
      transmision_id: transmisionId,
      requisito_entregado_id:
        requisitoEntregado?.id ?? dto.requisito_entregado_id ?? null,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.adjuntoRepository.save(entidad);
      return {
        message: 'Adjunto registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      this.logger.error(
        `Error al crear adjunto. Liquidación: ${transmisionId}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryTributarioAdjuntoDto,
  ): Promise<PaginatedResponse<TributarioAdjuntoResponse>> {
    const {
      page = 1,
      limit = 10,
      transmision_id,
      mime_type,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof TributarioAdjunto> = {
      createdAt: 'createdAt',
      orden: 'orden',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'orden';

    const filtros: FindOptionsWhere<TributarioAdjunto> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (transmision_id) {
      filtros.transmision_id = transmision_id;
    }

    if (mime_type) {
      filtros.mime_type = mime_type;
    }

    try {
      const [entidades, total] = await this.adjuntoRepository.findAndCount({
        where: filtros,
        relations: {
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
        `Error al listar adjuntos. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<TributarioAdjuntoResponse> {
    const entidad = await this.adjuntoRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException('No se encontró el adjunto solicitado.');
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateTributarioAdjuntoDto,
    idUsuario: string,
  ): Promise<TributarioAdjuntoMessageResponse> {
    const entidad = await this.adjuntoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró el adjunto solicitado.');
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un adjunto inactivo.',
      );
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.adjuntoRepository.save(entidad);
    return {
      message: 'Adjunto actualizado correctamente.',
    };
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<TributarioAdjuntoMessageResponse> {
    const entidad = await this.adjuntoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró el adjunto solicitado.');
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

    await this.adjuntoRepository.save(entidad);

    return {
      message: `Adjunto ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
