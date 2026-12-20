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

import { SujetoTransmision } from './entities/sujeto-transmision.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { CreateSujetoTransmisionDto } from './dto/create-sujeto-transmision.dto';
import { UpdateSujetoTransmisionDto } from './dto/update-sujeto-transmision.dto';
import { QuerySujetoTransmisionDto } from './dto/query-sujeto-transmision.dto';
import {
  SujetoTransmisionCreateResponse,
  SujetoTransmisionMessageResponse,
  SujetoTransmisionResponse,
} from './interface/sujeto-transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-sujeto-transmision.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Sujeto de Transmisión
 * Archivo: sujeto-transmision.service.ts
 * Descripción:
 * Lógica de negocio para gestionar sujetos de transmisión.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class SujetoTransmisionService {
  private readonly logger = new Logger(SujetoTransmisionService.name);

  constructor(
    @InjectRepository(SujetoTransmision)
    private readonly sujetoRepository: Repository<SujetoTransmision>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(PersonaNatural)
    private readonly personaNaturalRepository: Repository<PersonaNatural>,
    @InjectRepository(PersonaJuridica)
    private readonly personaJuridicaRepository: Repository<PersonaJuridica>,
  ) {}

  private validarPersonaUnica(
    personaNaturalId: string | null | undefined,
    personaJuridicaId: string | null | undefined,
  ): void {
    const tieneNatural = !!personaNaturalId;
    const tieneJuridica = !!personaJuridicaId;

    if (tieneNatural && tieneJuridica) {
      throw new BadRequestException(
        'Un sujeto no puede ser persona natural y jurídica a la vez.',
      );
    }

    if (!tieneNatural && !tieneJuridica) {
      throw new BadRequestException(
        'Un sujeto debe ser exactamente una persona: natural o jurídica.',
      );
    }
  }

  async crear(
    dto: CreateSujetoTransmisionDto,
    idUsuario: string,
  ): Promise<SujetoTransmisionCreateResponse> {
    await impedirEdicionTransmisionPagada(this.sujetoRepository.manager, dto.transmision_id);
    const transmision = await this.transmisionRepository.findOne({
      where: { id: dto.transmision_id },
    });
    if (!transmision) {
      throw new BadRequestException(
        'No existe la transmisión indicada.',
      );
    }

    this.validarPersonaUnica(dto.persona_natural_id, dto.persona_juridica_id);

    if (dto.persona_natural_id) {
      const persona = await this.personaNaturalRepository.findOne({
        where: { id: dto.persona_natural_id },
      });
      if (!persona) {
        throw new BadRequestException(
          'No existe la persona natural indicada.',
        );
      }
    }

    if (dto.persona_juridica_id) {
      const persona = await this.personaJuridicaRepository.findOne({
        where: { id: dto.persona_juridica_id },
      });
      if (!persona) {
        throw new BadRequestException(
          'No existe la persona jurídica indicada.',
        );
      }
    }

    const entidad = this.sujetoRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.sujetoRepository.save(entidad);
      return {
        message: 'Sujeto de transmisión registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese sujeto registrado para la transmisión.',
        );
      }
      this.logger.error(
        `Error al crear sujeto. Transmisión: ${dto.transmision_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QuerySujetoTransmisionDto,
  ): Promise<PaginatedResponse<SujetoTransmisionResponse>> {
    const {
      page = 1,
      limit = 10,
      transmision_id,
      rol,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof SujetoTransmision> = {
      createdAt: 'createdAt',
      rol: 'rol',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<SujetoTransmision> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (transmision_id) {
      filtros.transmision_id = transmision_id;
    }

    if (rol) {
      filtros.rol = rol;
    }

    try {
      const [entidades, total] = await this.sujetoRepository.findAndCount({
        where: filtros,
        relations: {
          persona_natural: true,
          persona_juridica: true,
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
        `Error al listar sujetos. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<SujetoTransmisionResponse> {
    const entidad = await this.sujetoRepository.findOne({
      where: { id },
      relations: {
        persona_natural: true,
        persona_juridica: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el sujeto de transmisión solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateSujetoTransmisionDto,
    idUsuario: string,
  ): Promise<SujetoTransmisionMessageResponse> {
    const registroPagoBloqueo = await this.sujetoRepository.findOne({ where: { id } });
    if (registroPagoBloqueo) await impedirEdicionTransmisionPagada(this.sujetoRepository.manager, registroPagoBloqueo.transmision_id);
    const entidad = await this.sujetoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el sujeto de transmisión solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un sujeto inactivo.',
      );
    }

    if (dto.transmision_id && dto.transmision_id !== entidad.transmision_id) {
      const transmision = await this.transmisionRepository.findOne({
        where: { id: dto.transmision_id },
      });
      if (!transmision) {
        throw new BadRequestException(
          'No existe la transmisión indicada.',
        );
      }
    }

    const naturalId =
      dto.persona_natural_id !== undefined
        ? dto.persona_natural_id
        : entidad.persona_natural_id;
    const juridicaId =
      dto.persona_juridica_id !== undefined
        ? dto.persona_juridica_id
        : entidad.persona_juridica_id;
    this.validarPersonaUnica(naturalId, juridicaId);

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.sujetoRepository.save(entidad);
      return {
        message: 'Sujeto de transmisión actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe ese sujeto registrado para la transmisión.',
        );
      }
      this.logger.error(
        `Error al actualizar sujeto. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<SujetoTransmisionMessageResponse> {
    const registroPagoBloqueo = await this.sujetoRepository.findOne({ where: { id } });
    if (registroPagoBloqueo) await impedirEdicionTransmisionPagada(this.sujetoRepository.manager, registroPagoBloqueo.transmision_id);
    const entidad = await this.sujetoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el sujeto de transmisión solicitado.',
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

    await this.sujetoRepository.save(entidad);

    return {
      message: `Sujeto de transmisión ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}