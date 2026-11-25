import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { Transmision } from './entities/transmision.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { Inmueble } from '../inmueble/entities/inmueble.entity';
import { Mueble } from '../mueble/entities/mueble.entity';
import { CreateTransmisionDto } from './dto/create-transmision.dto';
import { UpdateTransmisionDto } from './dto/update-transmision.dto';
import { QueryTransmisionDto } from './dto/query-transmision.dto';
import {
  TransmisionCreateResponse,
  TransmisionMessageResponse,
  TransmisionResponse,
} from './interface/transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-transmision.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: transmision.service.ts
 * Descripción:
 * Lógica de negocio para gestionar transmisiones.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class TransmisionService {
  private readonly logger = new Logger(TransmisionService.name);
  private readonly pasosAtencion = [
    'SOLICITUD',
    'BIEN',
    'PARTICIPANTES',
    'DOCUMENTOS',
    'VALORACION',
    'PAGO',
    'CONTROL',
    'ENTREGA',
  ];

  constructor(
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
    @InjectRepository(Inmueble)
    private readonly inmuebleRepository: Repository<Inmueble>,
    @InjectRepository(Mueble)
    private readonly muebleRepository: Repository<Mueble>,
  ) {}

  private validarBienUnico(
    inmuebleId: string | null | undefined,
    muebleId: string | null | undefined,
  ): void {
    const tieneInmueble = !!inmuebleId;
    const tieneMueble = !!muebleId;

    if (tieneInmueble && tieneMueble) {
      throw new BadRequestException(
        'Una transmisión no puede tener inmueble y mueble a la vez.',
      );
    }

    if (!tieneInmueble && !tieneMueble) {
      throw new BadRequestException(
        'Una transmisión debe tener exactamente un bien: inmueble o mueble.',
      );
    }
  }

  async crear(
    dto: CreateTransmisionDto,
    idUsuario: string,
  ): Promise<TransmisionCreateResponse> {
    const tramite = await this.tramiteRepository.findOne({
      where: { id: dto.tramite_id },
    });
    if (!tramite) {
      throw new BadRequestException('No existe el trámite indicado.');
    }

    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    this.validarBienUnico(dto.inmueble_id, dto.mueble_id);

    if (dto.inmueble_id) {
      const inmueble = await this.inmuebleRepository.findOne({
        where: { id: dto.inmueble_id },
      });
      if (!inmueble) {
        throw new BadRequestException('No existe el inmueble indicado.');
      }
    }

    if (dto.mueble_id) {
      const mueble = await this.muebleRepository.findOne({
        where: { id: dto.mueble_id },
      });
      if (!mueble) {
        throw new BadRequestException('No existe el mueble indicado.');
      }
    }

    const existente = await this.transmisionRepository.findOne({
      where: { tramite_id: dto.tramite_id },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe una transmisión registrada para ese trámite.',
      );
    }

    const entidad = this.transmisionRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.transmisionRepository.save(entidad);
      return {
        message: 'Transmisión registrada correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una transmisión registrada para ese trámite.',
        );
      }
      this.logger.error(
        `Error al crear transmisión. Trámite: ${dto.tramite_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryTransmisionDto,
  ): Promise<PaginatedResponse<TransmisionResponse>> {
    const {
      page = 1,
      limit = 10,
      tramite_id,
      subtipo_tramite_id,
      estado_transmision,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Transmision> = {
      createdAt: 'createdAt',
      fecha_hecho_generador: 'fecha_hecho_generador',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Transmision> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (tramite_id) {
      filtros.tramite_id = tramite_id;
    }

    if (subtipo_tramite_id) {
      filtros.subtipo_tramite_id = subtipo_tramite_id;
    }

    if (estado_transmision) {
      filtros.estado_transmision = estado_transmision;
    }

    try {
      const [entidades, total] = await this.transmisionRepository.findAndCount({
        where: filtros,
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
        `Error al listar transmisiones. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<TransmisionResponse> {
    const entidad = await this.transmisionRepository.findOne({
      where: { id },
      relations: {
        subtipo_tramite: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión solicitada.');
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateTransmisionDto,
    idUsuario: string,
  ): Promise<TransmisionMessageResponse> {
    const entidad = await this.transmisionRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión solicitada.');
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar una transmisión inactiva.',
      );
    }

    if (dto.tramite_id && dto.tramite_id !== entidad.tramite_id) {
      const tramite = await this.tramiteRepository.findOne({
        where: { id: dto.tramite_id },
      });
      if (!tramite) {
        throw new BadRequestException('No existe el trámite indicado.');
      }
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

    const inmuebleId =
      dto.inmueble_id !== undefined ? dto.inmueble_id : entidad.inmueble_id;
    const muebleId =
      dto.mueble_id !== undefined ? dto.mueble_id : entidad.mueble_id;
    this.validarBienUnico(inmuebleId, muebleId);

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.transmisionRepository.save(entidad);
      return {
        message: 'Transmisión actualizada correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una transmisión registrada para ese trámite.',
        );
      }
      this.logger.error(
        `Error al actualizar transmisión. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async actualizarProgreso(
    id: string,
    pasoActual: string,
    idUsuario: string,
  ): Promise<TransmisionResponse> {
    const entidad = await this.transmisionRepository.findOne({
      where: { id, estado: 'ACTIVO' },
    });
    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión activa.');
    }

    const pasoDestino = this.pasosAtencion.indexOf(pasoActual);
    const pasoGuardado = this.pasosAtencion.indexOf(
      entidad.paso_actual || 'SOLICITUD',
    );
    if (pasoDestino < 0) {
      throw new BadRequestException(
        'El paso de atención tributaria no es válido.',
      );
    }
    if (Math.abs(pasoDestino - pasoGuardado) > 1) {
      throw new BadRequestException(
        'Navegue los pasos de la atención en orden, uno por uno.',
      );
    }

    entidad.paso_actual = pasoActual;
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;
    await this.transmisionRepository.save(entidad);
    return this.buscarPorId(id);
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<TransmisionMessageResponse> {
    const entidad = await this.transmisionRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión solicitada.');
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

    await this.transmisionRepository.save(entidad);

    return {
      message: `Transmisión ${
        nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
      } correctamente.`,
    };
  }
}
