import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import {
  TipoTramite,
  type GrupoTipoTramite,
} from './entities/tipo-tramite.entity';
import { CreateTipoTramiteDto } from './dto/create-tipo-tramite.dto';
import { UpdateTipoTramiteDto } from './dto/update-tipo-tramite.dto';

interface FiltrosTipoTramite {
  grupo?: GrupoTipoTramite;
  search?: string;
  status?: 'ACTIVO' | 'INACTIVO' | 'TODOS';
}

@Injectable()
export class TipoTramiteService {
  constructor(
    @InjectRepository(TipoTramite)
    private readonly repository: Repository<TipoTramite>,
  ) {}

  listar(filtros: FiltrosTipoTramite = {}) {
    const query = this.repository
      .createQueryBuilder('tipo')
      .orderBy('tipo.nombre', 'ASC');
    if (filtros.status && filtros.status !== 'TODOS') {
      query.andWhere('tipo.estado = :estado', { estado: filtros.status });
    } else if (!filtros.status) {
      query.andWhere('tipo.estado = :estado', { estado: 'ACTIVO' });
    }
    if (filtros.grupo) {
      query.andWhere('tipo.grupo = :grupo', { grupo: filtros.grupo });
    }
    if (filtros.search?.trim()) {
      query.andWhere(
        '(tipo.nombre ILIKE :search OR tipo.descripcion ILIKE :search OR tipo.grupo ILIKE :search)',
        { search: `%${filtros.search.trim()}%` },
      );
    }
    return query.getMany();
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

  async crear(dto: CreateTipoTramiteDto, userId: string) {
    try {
      const tipo = this.repository.create({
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
    if (dto.nombre !== undefined) tipo.nombre = dto.nombre.trim();
    if (dto.grupo !== undefined) tipo.grupo = dto.grupo;
    if (dto.descripcion !== undefined)
      tipo.descripcion = dto.descripcion?.trim() || null;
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
