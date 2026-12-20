import { impedirEdicionTransmisionPagada } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';

import { RequisitoTransmision } from './entities/requisito-transmision.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { RequisitoTributario } from '../requisito-tributario/entities/requisito-tributario.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CreateRequisitoTransmisionDto } from './dto/create-requisito-transmision.dto';
import { UpdateRequisitoTransmisionDto } from './dto/update-requisito-transmision.dto';
import { QueryRequisitoTransmisionDto } from './dto/query-requisito-transmision.dto';
import {
  RequisitoTransmisionCreateResponse,
  RequisitoTransmisionMessageResponse,
  RequisitoTransmisionResponse,
} from './interface/requisito-transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-requisito-transmision.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Requisito de Transmisión
 * Archivo: requisito-transmision.service.ts
 * Descripción:
 * Lógica de negocio para gestionar requisitos de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class RequisitoTransmisionService {
  private readonly logger = new Logger(RequisitoTransmisionService.name);

  constructor(
    @InjectRepository(RequisitoTransmision)
    private readonly requisitoTransmisionRepository: Repository<RequisitoTransmision>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(RequisitoTributario)
    private readonly requisitoTributarioRepository: Repository<RequisitoTributario>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
  ) {}

  private async validarCoherenciaSubtipo(
    transmisionId: string,
    requisitoTributarioId: string,
  ): Promise<void> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: transmisionId },
    });
    if (!transmision) {
      throw new BadRequestException('No existe la transmisión indicada.');
    }

    const requisitoTrib = await this.requisitoTributarioRepository.findOne({
      where: { id: requisitoTributarioId },
    });
    if (!requisitoTrib) {
      throw new BadRequestException(
        'No existe el requisito tributario indicado.',
      );
    }

    const subtipo = await this.subtipoRepository.findOne({
      where: { id: transmision.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    if (requisitoTrib.tipo_tramite_id !== subtipo.tipo_tramite_id) {
      throw new BadRequestException(
        'El tipo de trámite del requisito tributario no coincide con el subtipo indicado.',
      );
    }
  }

  async crear(
    dto: CreateRequisitoTransmisionDto,
    idUsuario: string,
  ): Promise<RequisitoTransmisionCreateResponse> {
    await impedirEdicionTransmisionPagada(this.requisitoTransmisionRepository.manager, dto.transmision_id);
    await this.validarCoherenciaSubtipo(
      dto.transmision_id,
      dto.requisito_trib_id,
    );

    const existente = await this.requisitoTransmisionRepository.findOne({
      where: {
        transmision_id: dto.transmision_id,
        requisito_trib_id: dto.requisito_trib_id,
      },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe ese requisito registrado para la transmisión.',
      );
    }

    const entidad = this.requisitoTransmisionRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.requisitoTransmisionRepository.save(entidad);
      return {
        message: 'Requisito de transmisión registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese requisito registrado para la transmisión.',
        );
      }
      this.logger.error(
        `Error al crear requisito de transmisión. Transmisión: ${dto.transmision_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryRequisitoTransmisionDto,
  ): Promise<PaginatedResponse<RequisitoTransmisionResponse>> {
    const {
      page = 1,
      limit = 10,
      transmision_id,
      requisito_trib_id,
      entregado,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof RequisitoTransmision> = {
      createdAt: 'createdAt',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<RequisitoTransmision> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (transmision_id) {
      filtros.transmision_id = transmision_id;
    }

    if (requisito_trib_id) {
      filtros.requisito_trib_id = requisito_trib_id;
    }

    if (entregado !== undefined) {
      filtros.entregado = entregado;
    }

    try {
      const [entidades, total] =
        await this.requisitoTransmisionRepository.findAndCount({
          where: filtros,
          relations: {
            requisito_tributario: { requisito: true },
            verificador: true,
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
        `Error al listar requisitos de transmisión. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<RequisitoTransmisionResponse> {
    const entidad = await this.requisitoTransmisionRepository.findOne({
      where: { id },
      relations: {
        requisito_tributario: { requisito: true },
        verificador: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito de transmisión solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateRequisitoTransmisionDto,
    idUsuario: string,
  ): Promise<RequisitoTransmisionMessageResponse> {
    const registroPagoBloqueo = await this.requisitoTransmisionRepository.findOne({ where: { id } });
    if (registroPagoBloqueo) await impedirEdicionTransmisionPagada(this.requisitoTransmisionRepository.manager, registroPagoBloqueo.transmision_id);
    const entidad = await this.requisitoTransmisionRepository.findOne({
      where: { id },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito de transmisión solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un requisito de transmisión inactivo.',
      );
    }

    const estadoRevision = dto.estado_revision ?? entidad.estado_revision;
    const observacion =
      dto.observaciones?.trim() || entidad.observaciones?.trim();
    if (estadoRevision === 'OBSERVADO' && !observacion) {
      throw new BadRequestException(
        'Ingrese una observación antes de marcar el requisito como observado.',
      );
    }

    if (dto.transmision_id || dto.requisito_trib_id) {
      const transmisionId = dto.transmision_id ?? entidad.transmision_id;
      const requisitoTribId =
        dto.requisito_trib_id ?? entidad.requisito_trib_id;
      await this.validarCoherenciaSubtipo(
        transmisionId,
        requisitoTribId,
      );
    }

    Object.assign(entidad, dto);
    entidad.estado_revision = estadoRevision;
    entidad.entregado = estadoRevision === 'VERIFICADO';
    if (estadoRevision === 'VERIFICADO') {
      entidad.verificado_por = idUsuario;
      entidad.verificador = { id: idUsuario } as Usuario;
      entidad.fecha_verificacion = new Date();
    } else {
      entidad.verificado_por = null;
      entidad.verificador = null;
      entidad.fecha_verificacion = null;
    }
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.requisitoTransmisionRepository.save(entidad);
      return {
        message: 'Requisito de transmisión actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese requisito registrado para la transmisión.',
        );
      }
      this.logger.error(
        `Error al actualizar requisito de transmisión. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<RequisitoTransmisionMessageResponse> {
    const registroPagoBloqueo = await this.requisitoTransmisionRepository.findOne({ where: { id } });
    if (registroPagoBloqueo) await impedirEdicionTransmisionPagada(this.requisitoTransmisionRepository.manager, registroPagoBloqueo.transmision_id);
    const entidad = await this.requisitoTransmisionRepository.findOne({
      where: { id },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito de transmisión solicitado.',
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

    await this.requisitoTransmisionRepository.save(entidad);

    return {
      message: `Requisito de transmisión ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
