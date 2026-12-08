import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { TramitePersona } from './entities/tramite-persona.entity';
import { Tramite } from '../tramite/entities/tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';

import { CreateTramitePersonaDto } from './dto/create-tramite-persona.dto';
import { UpdateTramitePersonaDto } from './dto/update-tramite-persona.dto';
import { QueryTramitePersonaDto } from './dto/query-tramite-persona.dto';

import {
  TramitePersonaResponse,
  TramitePersonaMessageResponse,
  TramitePersonaTitularResponse,
  TramitePersonaResumenResponse,
  TramitePersonaValidacionResponse,
} from './interface/tramite-persona-response.interface';
import { mapearRespuesta } from './util/map-response-tramite-persona.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

@Injectable()
export class TramitePersonaService {
  constructor(
    @InjectRepository(TramitePersona)
    private readonly repository: Repository<TramitePersona>,
    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,
    @InjectRepository(PersonaNatural)
    private readonly personaNaturalRepository: Repository<PersonaNatural>,
    @InjectRepository(PersonaJuridica)
    private readonly personaJuridicaRepository: Repository<PersonaJuridica>,
  ) {}

  private async obtenerTramiteActivo(tramiteId: string): Promise<Tramite> {
    const tramite = await this.tramiteRepository.findOne({
      where: { id: tramiteId, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite) {
      throw new NotFoundException('Trámite activo no encontrado.');
    }
    return tramite;
  }

  private validarXorPersona(
    naturalId: string | null | undefined,
    juridicaId: string | null | undefined,
  ): void {
    const tieneNatural = Boolean(naturalId);
    const tieneJuridica = Boolean(juridicaId);
    if (tieneNatural === tieneJuridica) {
      throw new BadRequestException(
        'Debe indicar exactamente una persona: natural o jurídica, no ambas ni ninguna.',
      );
    }
  }

  private async verificarTitularUnico(
    tramiteId: string,
    excluirId?: string,
  ): Promise<void> {
    const builder = this.repository
      .createQueryBuilder('tp')
      .where('tp.tramite_id = :tramiteId', { tramiteId })
      .andWhere('tp.titular = true')
      .andWhere('tp._deleted_at IS NULL');
    if (excluirId) {
      builder.andWhere('tp.id <> :excluirId', { excluirId });
    }
    const count = await builder.getCount();
    if (count > 0) {
      throw new ConflictException(
        'El trámite ya tiene un titular activo registrado.',
      );
    }
  }

  async crear(
    tramiteId: string,
    dto: CreateTramitePersonaDto,
    usuarioId: string,
  ): Promise<TramitePersonaResponse> {
    await this.obtenerTramiteActivo(tramiteId);

    this.validarXorPersona(dto.persona_natural_id, dto.persona_juridica_id);

    if (dto.persona_natural_id) {
      const persona = await this.personaNaturalRepository.findOne({
        where: {
          id: dto.persona_natural_id,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
      });
      if (!persona) {
        throw new NotFoundException(
          'La persona natural no existe o no está activa.',
        );
      }
    }

    if (dto.persona_juridica_id) {
      const persona = await this.personaJuridicaRepository.findOne({
        where: {
          id: dto.persona_juridica_id,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
      });
      if (!persona) {
        throw new NotFoundException(
          'La persona jurídica no existe o no está activa.',
        );
      }
    }

    const esTitular = dto.titular === true;
    if (esTitular) {
      await this.verificarTitularUnico(tramiteId);
    }

    const nuevo = this.repository.create({
      tramite_id: tramiteId,
      persona_natural_id: dto.persona_natural_id ?? null,
      persona_juridica_id: dto.persona_juridica_id ?? null,
      titular: esTitular,
      observacion: dto.observacion ?? null,
      estado: 'ACTIVO',
      user_created: usuarioId,
    });

    const guardado = await this.repository.save(nuevo);
    return this.buscarPorId(tramiteId, guardado.id);
  }

  async listar(
    tramiteId: string,
    query: QueryTramitePersonaDto,
  ): Promise<PaginatedResponse<TramitePersonaResponse>> {
    await this.obtenerTramiteActivo(tramiteId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const builder = this.repository
      .createQueryBuilder('tp')
      .leftJoinAndSelect('tp.persona_natural', 'persona_natural')
      .leftJoinAndSelect('tp.persona_juridica', 'persona_juridica')
      .where('tp.tramite_id = :tramiteId', { tramiteId })
      .andWhere('tp._deleted_at IS NULL');

    if (query.status && query.status !== 'TODOS') {
      builder.andWhere('tp.estado = :estado', { estado: query.status });
    } else if (!query.status) {
      builder.andWhere('tp.estado = :estado', { estado: 'ACTIVO' });
    }

    if (query.titular !== undefined) {
      builder.andWhere('tp.titular = :titular', { titular: query.titular });
    }

    if (query.tipo_persona === 'NATURAL') {
      builder.andWhere('tp.persona_natural_id IS NOT NULL');
    } else if (query.tipo_persona === 'JURIDICA') {
      builder.andWhere('tp.persona_juridica_id IS NOT NULL');
    }

    if (query.persona_natural_id) {
      builder.andWhere('tp.persona_natural_id = :pnid', {
        pnid: query.persona_natural_id,
      });
    }
    if (query.persona_juridica_id) {
      builder.andWhere('tp.persona_juridica_id = :pjid', {
        pjid: query.persona_juridica_id,
      });
    }

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      builder.andWhere(
        '(persona_natural.nombres ILIKE :term OR persona_natural.apellido_paterno ILIKE :term OR persona_natural.apellido_materno ILIKE :term OR persona_natural.numero_documento ILIKE :term OR persona_juridica.razon_social ILIKE :term OR persona_juridica.nit ILIKE :term)',
        { term },
      );
    }

    if (query.startDate) {
      builder.andWhere('tp._created_at >= :desde', { desde: query.startDate });
    }
    if (query.endDate) {
      builder.andWhere('tp._created_at <= :hasta', { hasta: query.endDate });
    }

    const [rows, total] = await builder
      .orderBy('tp._created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const totalPages = Math.ceil(total / limit);
    return {
      items: rows.map(mapearRespuesta),
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  async buscarPorId(
    tramiteId: string,
    id: string,
  ): Promise<TramitePersonaResponse> {
    const registro = await this.repository.findOne({
      where: { id, tramite_id: tramiteId, deleted_at: IsNull() },
      relations: { persona_natural: true, persona_juridica: true },
    });
    if (!registro) {
      throw new NotFoundException(
        'No existe la persona asociada al trámite indicado.',
      );
    }
    return mapearRespuesta(registro);
  }

  async actualizar(
    tramiteId: string,
    id: string,
    dto: UpdateTramitePersonaDto,
    usuarioId: string,
  ): Promise<TramitePersonaResponse> {
    await this.obtenerTramiteActivo(tramiteId);

    const registro = await this.repository.findOne({
      where: { id, tramite_id: tramiteId, deleted_at: IsNull() },
    });
    if (!registro) {
      throw new NotFoundException(
        'No existe la persona asociada al trámite indicado.',
      );
    }
    if (registro.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede actualizar un registro inactivo.',
      );
    }

    const nuevoNaturalId =
      dto.persona_natural_id !== undefined
        ? dto.persona_natural_id
        : registro.persona_natural_id;
    const nuevoJuridicaId =
      dto.persona_juridica_id !== undefined
        ? dto.persona_juridica_id
        : registro.persona_juridica_id;

    const cambiaPersona =
      dto.persona_natural_id !== undefined ||
      dto.persona_juridica_id !== undefined;

    if (cambiaPersona) {
      this.validarXorPersona(nuevoNaturalId, nuevoJuridicaId);

      if (dto.persona_natural_id) {
        const persona = await this.personaNaturalRepository.findOne({
          where: {
            id: dto.persona_natural_id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
        });
        if (!persona) {
          throw new NotFoundException(
            'La persona natural no existe o no está activa.',
          );
        }
      }
      if (dto.persona_juridica_id) {
        const persona = await this.personaJuridicaRepository.findOne({
          where: {
            id: dto.persona_juridica_id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
        });
        if (!persona) {
          throw new NotFoundException(
            'La persona jurídica no existe o no está activa.',
          );
        }
      }
    }

    const pasaATitular = dto.titular === true && registro.titular !== true;

    if (pasaATitular) {
      await this.verificarTitularUnico(tramiteId, registro.id);
    }

    if (dto.persona_natural_id !== undefined) {
      registro.persona_natural_id = dto.persona_natural_id ?? null;
    }
    if (dto.persona_juridica_id !== undefined) {
      registro.persona_juridica_id = dto.persona_juridica_id ?? null;
    }
    if (dto.titular !== undefined) {
      registro.titular = dto.titular;
    }
    if (dto.observacion !== undefined) {
      registro.observacion = dto.observacion ?? null;
    }

    registro.user_update = usuarioId;
    registro.updated_at = new Date();

    await this.repository.save(registro);
    return this.buscarPorId(tramiteId, id);
  }

  async cambiarEstado(
    tramiteId: string,
    id: string,
    usuarioId: string,
  ): Promise<TramitePersonaMessageResponse> {
    const registro = await this.repository.findOne({
      where: { id, tramite_id: tramiteId },
    });
    if (!registro) {
      throw new NotFoundException(
        'No existe la persona asociada al trámite indicado.',
      );
    }

    const nuevoEstado = registro.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    registro.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      registro.deleted_at = new Date();
      registro.user_delete = usuarioId;
      registro.user_update = null;
      // Si el titular se inactiva, deja de ser titular para liberar la unicidad.
      registro.titular = false;
    } else {
      registro.deleted_at = null;
      registro.user_delete = null;
      registro.user_update = usuarioId;
    }

    await this.repository.save(registro);

    return {
      message: `Registro ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente.`,
    };
  }

  // ======================================================
  // ENDPOINTS ADICIONALES (A, B, D)
  // ======================================================

  /** GET /tramites/:tramiteId/personas/titular */
  async obtenerTitular(
    tramiteId: string,
  ): Promise<TramitePersonaTitularResponse> {
    await this.obtenerTramiteActivo(tramiteId);
    const titular = await this.repository.findOne({
      where: {
        tramite_id: tramiteId,
        titular: true,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { persona_natural: true, persona_juridica: true },
    });
    return {
      tramite_id: tramiteId,
      titular: titular ? mapearRespuesta(titular) : null,
    };
  }

  /** GET /tramites/:tramiteId/personas/resumen */
  async obtenerResumen(
    tramiteId: string,
  ): Promise<TramitePersonaResumenResponse> {
    await this.obtenerTramiteActivo(tramiteId);

    const registros = await this.repository.find({
      where: { tramite_id: tramiteId, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: { persona_natural: true, persona_juridica: true },
      order: { created_at: 'ASC' },
    });

    const titular = registros.find((r) => r.titular) ?? null;
    const noTitulares = registros.filter((r) => !r.titular);

    // En el modelo actual no existe distinción "solicitante" vs "representante".
    // Se devuelven los no titulares en 'representantes' y 'solicitantes' queda vacío
    // hasta que el negocio defina la regla. No se inventa.
    return {
      tramite_id: tramiteId,
      titular: titular ? mapearRespuesta(titular) : null,
      solicitantes: [],
      representantes: noTitulares.map(mapearRespuesta),
      total_personas: registros.length,
    };
  }

  /** GET /tramites/:tramiteId/personas/validar */
  async validar(tramiteId: string): Promise<TramitePersonaValidacionResponse> {
    await this.obtenerTramiteActivo(tramiteId);

    const titularActivo = await this.repository.findOne({
      where: {
        tramite_id: tramiteId,
        titular: true,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
    });

    const faltantes: 'TITULAR'[] = [];
    if (!titularActivo) faltantes.push('TITULAR');

    return {
      tramite_id: tramiteId,
      ok: faltantes.length === 0,
      faltantes,
    };
  }

  /** PATCH /tramites/:tramiteId/personas/:id/titular
   *  Marca esta persona como titular y desmarca (titular=false) al titular anterior
   *  en una sola transacción. */
  async establecerTitular(
    tramiteId: string,
    id: string,
    usuarioId: string,
  ): Promise<TramitePersonaTitularResponse> {
    await this.obtenerTramiteActivo(tramiteId);

    const registro = await this.repository.findOne({
      where: { id, tramite_id: tramiteId, deleted_at: IsNull() },
    });
    if (!registro) {
      throw new NotFoundException(
        'No existe la persona asociada al trámite indicado.',
      );
    }
    if (registro.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede designar como titular un registro inactivo.',
      );
    }

    await this.repository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(TramitePersona);

      // Desmarcar al titular anterior (si existe y no es el mismo).
      const titularesAnteriores = await repo.find({
        where: {
          tramite_id: tramiteId,
          titular: true,
          deleted_at: IsNull(),
        },
      });
      const fechaActualizacion = new Date();
      for (const titularAnterior of titularesAnteriores) {
        if (titularAnterior.id === id) continue;
        titularAnterior.titular = false;
        titularAnterior.user_update = usuarioId;
        titularAnterior.updated_at = fechaActualizacion;
        await repo.save(titularAnterior);
      }

      // Marcar este registro como titular.
      registro.titular = true;
      registro.user_update = usuarioId;
      registro.updated_at = fechaActualizacion;
      await repo.save(registro);
    });

    return this.obtenerTitular(tramiteId);
  }
}
