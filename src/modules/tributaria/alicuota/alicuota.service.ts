import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { Alicuota } from './entities/alicuota.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import { CreateAlicuotaDto } from './dto/create-alicuota.dto';
import { UpdateAlicuotaDto } from './dto/update-alicuota.dto';
import { QueryAlicuotaDto } from './dto/query-alicuota.dto';
import {
  AlicuotaCreateResponse,
  AlicuotaMessageResponse,
  AlicuotaResponse,
} from './interface/alicuota-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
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
    @InjectRepository(TipoTramite)
    private readonly tipoTramiteRepository: Repository<TipoTramite>,
  ) {}

  async crear(
    dto: CreateAlicuotaDto,
    idUsuario: string,
  ): Promise<AlicuotaCreateResponse> {
    const tipoTramite = await this.tipoTramiteRepository.findOne({
      where: { id: dto.tipo_tramite_id, grupo: 'TRIBUTARIO', estado: 'ACTIVO' },
    });
    if (!tipoTramite) {
      throw new BadRequestException(
        'No existe un tipo de trámite activo del grupo TRIBUTARIO con ese identificador.',
      );
    }

    if (dto.vigente_hasta && dto.vigente_hasta < dto.vigente_desde) {
      throw new BadRequestException(
        'La fecha vigente_hasta no puede ser anterior a vigente_desde.',
      );
    }

    const entidad = this.alicuotaRepository.create({
      ...dto,
      tipo_tramite: tipoTramite,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    const guardada = await this.alicuotaRepository.save(entidad);
    return {
      message: 'Alícuota registrada correctamente.',
      id: guardada.id,
    };
  }

  async listar(
    query: QueryAlicuotaDto,
  ): Promise<PaginatedResponse<AlicuotaResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      tipo_tramite_id,
      parentesco,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Alicuota> = {
      createdAt: 'createdAt',
      parentesco: 'parentesco',
      porcentaje: 'porcentaje',
      vigente_desde: 'vigente_desde',
      vigente_hasta: 'vigente_hasta',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Alicuota> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (tipo_tramite_id) {
      filtros.tipo_tramite_id = tipo_tramite_id;
    }

    if (parentesco) {
      filtros.parentesco = parentesco;
    }

    const condiciones: FindOptionsWhere<Alicuota>[] = [];

    if (search?.trim()) {
      const busqueda = `%${search.trim()}%`;
      condiciones.push({ ...filtros, parentesco: ILike(busqueda) });
      condiciones.push({
        ...filtros,
        tipo_tramite: { nombre: ILike(busqueda) },
      });
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.alicuotaRepository.findAndCount({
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
        tipo_tramite: true,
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

    if (dto.tipo_tramite_id && dto.tipo_tramite_id !== entidad.tipo_tramite_id) {
      const tipoTramite = await this.tipoTramiteRepository.findOne({
        where: { id: dto.tipo_tramite_id, grupo: 'TRIBUTARIO', estado: 'ACTIVO' },
      });
      if (!tipoTramite) {
        throw new BadRequestException(
          'No existe un tipo de trámite activo del grupo TRIBUTARIO con ese identificador.',
        );
      }
      entidad.tipo_tramite = tipoTramite;
    }

    const vigenteDesde = dto.vigente_desde ?? entidad.vigente_desde;
    const vigenteHasta =
      dto.vigente_hasta !== undefined
        ? dto.vigente_hasta
        : entidad.vigente_hasta;
    if (vigenteHasta && vigenteHasta < vigenteDesde) {
      throw new BadRequestException(
        'La fecha vigente_hasta no puede ser anterior a vigente_desde.',
      );
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.alicuotaRepository.save(entidad);
    return { message: 'Alícuota actualizada correctamente.' };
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
