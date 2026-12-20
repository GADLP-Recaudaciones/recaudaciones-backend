import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOptionsWhere,
  In,
  IsNull,
  QueryFailedError,
  Repository,
} from 'typeorm';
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

  async listar(filtros: FiltrosTipoTramite = {}) {
    const where: FindOptionsWhere<TipoTramite> = {};

    if (filtros.status && filtros.status !== 'TODOS') {
      where.estado = filtros.status;
    } else if (!filtros.status) {
      where.estado = 'ACTIVO';
    }

    if (filtros.grupo) {
      where.grupo = filtros.grupo;
    }

    if (filtros.unidad_organizacional_id) {
      where.unidad_organizacional_id = filtros.unidad_organizacional_id;
    }

    let tipos = await this.repository.find({
      where,
      relations: {
        unidad_organizacional: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
      order: {
        nombre: 'ASC',
      },
    });

    if (filtros.unidad_organizacional_id) {
      tipos = tipos.filter(
        (tipo) => tipo.unidad_organizacional?.estado === 'ACTIVO',
      );
    }

    if (filtros.search?.trim()) {
      const search = filtros.search.trim().toLowerCase();

      tipos = tipos.filter(
        (tipo) =>
          tipo.nombre.toLowerCase().includes(search) ||
          tipo.descripcion?.toLowerCase().includes(search) ||
          tipo.grupo.toLowerCase().includes(search),
      );
    }

    return tipos;
  }

  async buscarPorId(id: string): Promise<TipoTramite> {
    const tipo = await this.repository.findOne({
      where: { id },
      relations: {
        unidad_organizacional: true,
      },
    });

    if (!tipo) {
      throw new NotFoundException(
        'No se encontró el tipo de trámite solicitado.',
      );
    }

    return tipo;
  }

  private async obtenerUnidadOrganizacional(
    unidadId: string | null | undefined,
  ): Promise<UnidadOrganizacional | null> {
    if (!unidadId) return null;

    const unidad = await this.unidadRepository.findOne({
      where: {
        id: unidadId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!unidad) {
      throw new NotFoundException(
        'La unidad organizacional no existe o no está activa.',
      );
    }

    return unidad;
  }

  async crear(dto: CreateTipoTramiteDto, userId: string) {
    try {
      const unidad = await this.obtenerUnidadOrganizacional(
        dto.unidad_organizacional_id,
      );

      const tipo = this.repository.create({
        unidad_organizacional_id: unidad?.id ?? null,
        unidad_organizacional: unidad ?? null,
        nombre: dto.nombre.trim(),
        grupo: dto.grupo,
        descripcion: dto.descripcion?.trim() || null,
        estado: 'ACTIVO',
        _user_created: userId,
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

    if (dto.descripcion !== undefined) {
      tipo.descripcion = dto.descripcion?.trim() || null;
    }

    if (dto.unidad_organizacional_id !== undefined) {
      const unidad = await this.obtenerUnidadOrganizacional(
        dto.unidad_organizacional_id,
      );

      tipo.unidad_organizacional_id = unidad?.id ?? null;
      tipo.unidad_organizacional = unidad;
    }

    tipo._user_update = userId;
    tipo._updated_at = new Date();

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

  async listarPorUnidad(unidadesIds: string | string[]) {
    const ids = [
      ...new Set(
        (Array.isArray(unidadesIds) ? unidadesIds : [unidadesIds]).filter(
          Boolean,
        ),
      ),
    ];

    if (!ids.length) {
      return [];
    }

    const unidades = await this.unidadRepository.find({
      where: {
        id: In(ids),
        deletedAt: IsNull(),
      },
    });

    const unidadesEncontradas = unidades.map((unidad) => unidad.id);

    const unidadesNoEncontradas = ids.filter(
      (id) => !unidadesEncontradas.includes(id),
    );

    if (unidadesNoEncontradas.length) {
      throw new NotFoundException(
        `No se encontraron las siguientes unidades organizacionales: ${unidadesNoEncontradas.join(', ')}`,
      );
    }

    return this.repository.find({
      where: {
        unidad_organizacional_id: In(ids),
        _deleted_at: IsNull(),
      },
      relations: {
        unidad_organizacional: true,
      },
      order: {
        nombre: 'ASC',
      },
    });
  }

  async cambiarEstado(id: string, userId: string) {
    const tipo = await this.buscarPorId(id);

    tipo.estado = tipo.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    tipo._deleted_at = tipo.estado === 'INACTIVO' ? new Date() : null;
    tipo._user_update = userId;
    tipo._user_delete = tipo.estado === 'INACTIVO' ? userId : null;
    tipo._updated_at = new Date();

    const actualizado = await this.repository.save(tipo);

    return {
      message: `Tipo de trámite ${
        actualizado.estado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
