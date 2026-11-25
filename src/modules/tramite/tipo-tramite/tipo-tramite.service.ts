import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { TipoTramite, type GrupoTipoTramite } from './entities/tipo-tramite.entity';
import { CreateTipoTramiteDto } from './dto/create-tipo-tramite.dto';

@Injectable()
export class TipoTramiteService {
  constructor(@InjectRepository(TipoTramite) private readonly repository: Repository<TipoTramite>) {}

  listar(grupo?: GrupoTipoTramite) {
    const query = this.repository.createQueryBuilder('tipo')
      .where('tipo.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('tipo._deleted_at IS NULL')
      .orderBy('tipo.nombre', 'ASC');
    if (grupo) query.andWhere('tipo.grupo = :grupo', { grupo });
    return query.getMany();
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
      if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === '23505') {
        throw new ConflictException('Ya existe un tipo de trámite con ese nombre.');
      }
      throw error;
    }
  }
}
