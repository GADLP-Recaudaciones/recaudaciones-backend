import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, QueryFailedError, Repository } from 'typeorm';
import {
  TipoTramite,
  type GrupoTipoTramite,
} from './entities/tipo-tramite.entity';
import { CreateTipoTramiteDto } from './dto/create-tipo-tramite.dto';
import { UpdateTipoTramiteDto } from './dto/update-tipo-tramite.dto';
import { UnidadOrganizacional } from 'src/modules/seguridad/unidad-organizacional/entities/unidad-organizacional.entity';

interface FiltrosTipoTramite {
  grupo?: GrupoTipoTramite;
  search?: string;
  status?: 'ACTIVO' | 'INACTIVO' | 'TODOS';
  unidad_organizacional_id?: string;
}

@Injectable()
export class TipoTramiteService {
  constructor(
    @InjectRepository(TipoTramite)
    private readonly repository: Repository<TipoTramite>,
    @InjectRepository(UnidadOrganizacional)
    private readonly unidadRepository: Repository<UnidadOrganizacional>,
  ) {}

  listar(filtros: FiltrosTipoTramite = {}) {
    const query = this.repository
      .createQueryBuilder('tipo')
      .leftJoinAndSelect('tipo.unidad_organizacional', 'unidad_organizacional')
      .orderBy('tipo.nombre', 'ASC');
    if (filtros.status && filtros.status !== 'TODOS') {
      query.andWhere('tipo.estado = :estado', { estado: filtros.status });
    } else if (!filtros.status) {
      query.andWhere('tipo.estado = :estado', { estado: 'ACTIVO' });
    }
    if (filtros.grupo) {
      query.andWhere('tipo.grupo = :grupo', { grupo: filtros.grupo });
    }
    if (filtros.unidad_organizacional_id) {
      query
        .andWhere('tipo.unidad_organizacional_id = :uoid', {
          uoid: filtros.unidad_organizacional_id,
        })
        .andWhere('unidad_organizacional.estado = :uEstado', {
          uEstado: 'ACTIVO',
        });
    }
    if (filtros.search?.trim()) {
      query.andWhere(
        '(tipo.nombre ILIKE :search OR tipo.descripcion ILIKE :search OR tipo.grupo ILIKE :search)',
        { search: `%${filtros.search.trim()}%` },
      );
    }
    return query.getMany();
  }

  listarPorUnidad(unidadOrganizacionalId: string) {
    return this.repository
      .createQueryBuilder('tipo')
      .innerJoinAndSelect(
        'tipo.unidad_organizacional',
        'unidad_organizacional',
        'unidad_organizacional.estado = :uEstado AND unidad_organizacional._deleted_at IS NULL',
        { uEstado: 'ACTIVO' },
      )
      .where('tipo.unidad_organizacional_id = :uoid', {
        uoid: unidadOrganizacionalId,
      })
      .andWhere('tipo.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('tipo._deleted_at IS NULL')
      .orderBy('tipo.nombre', 'ASC')
      .getMany();
  }

  async buscarPorId(id: string): Promise<TipoTramite> {
    const tipo = await this.repository.findOne({ where: { id } });
    if (!tipo) {
      throw new NotFoundException(
        'No se encontró el tipo de trámite solicitado.',
      );
    }
    return tipo;
  }

  private async validarUnidadOrganizacional(
    unidadId: string | null | undefined,
  ): Promise<void> {
    if (!unidadId) return;
    const unidad = await this.unidadRepository.findOne({
      where: { id: unidadId, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!unidad) {
      throw new NotFoundException(
        'La unidad organizacional no existe o no está activa.',
      );
    }
  }

  async crear(dto: CreateTipoTramiteDto, userId: string) {
    await this.validarUnidadOrganizacional(dto.unidad_organizacional_id);
    try {
      const tipo = this.repository.create({
        unidad_organizacional_id: dto.unidad_organizacional_id ?? null,
        nombre: dto.nombre.trim(),
        grupo: dto.grupo,
        descripcion: dto.descripcion?.trim() || null,
        estado: 'ACTIVO',
        user_created: userId,
      });
      return await this.repository.save(tipo);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          'Ya existe un tipo de trámite con ese nombre.',
        );
      }
      throw error;
    }
  }

  async actualizar(id: string, dto: UpdateTipoTramiteDto, userId: string) {
    const tipo = await this.buscarPorId(id);
    if (tipo.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede editar un tipo de trámite inactivo.',
      );
    }
    if (dto.unidad_organizacional_id !== undefined) {
      await this.validarUnidadOrganizacional(dto.unidad_organizacional_id);
    }
    if (dto.nombre !== undefined) tipo.nombre = dto.nombre.trim();
    if (dto.grupo !== undefined) tipo.grupo = dto.grupo;
    if (dto.descripcion !== undefined)
      tipo.descripcion = dto.descripcion?.trim() || null;
    if (dto.unidad_organizacional_id !== undefined) {
      tipo.unidad_organizacional_id = dto.unidad_organizacional_id ?? null;
    }
    tipo.user_update = userId;
    tipo.updated_at = new Date();
    try {
      return await this.repository.save(tipo);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          'Ya existe un tipo de trámite con ese nombre.',
        );
      }
      throw error;
    }
  }

  async cambiarEstado(id: string, userId: string) {
    const tipo = await this.buscarPorId(id);
    tipo.estado = tipo.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    tipo.deleted_at = tipo.estado === 'INACTIVO' ? new Date() : null;
    tipo.user_update = userId;
    tipo.user_delete = tipo.estado === 'INACTIVO' ? userId : null;
    tipo.updated_at = new Date();
    const actualizado = await this.repository.save(tipo);
    return {
      message: `Tipo de trámite ${actualizado.estado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente.`,
    };
  }
}
