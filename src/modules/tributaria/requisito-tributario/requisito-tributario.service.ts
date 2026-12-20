import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { RequisitoTributario } from './entities/requisito-tributario.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';
import { CreateRequisitoTributarioDto } from './dto/create-requisito-tributario.dto';
import { UpdateRequisitoTributarioDto } from './dto/update-requisito-tributario.dto';
import { QueryRequisitoTributarioDto } from './dto/query-requisito-tributario.dto';
import {
  RequisitoTributarioCreateResponse,
  RequisitoTributarioMessageResponse,
  RequisitoTributarioResponse,
} from './interface/requisito-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-requisito-tributario.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Injectable()
export class RequisitoTributarioService {
  private readonly logger = new Logger(RequisitoTributarioService.name);

  constructor(
    @InjectRepository(RequisitoTributario)
    private readonly requisitoTributarioRepository: Repository<RequisitoTributario>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
    @InjectRepository(TipoTramite)
    private readonly tipoTramiteRepository: Repository<TipoTramite>,
    @InjectRepository(Requisito)
    private readonly requisitoRepository: Repository<Requisito>,
  ) {}

  private async obtenerTipoTributario(id: string): Promise<TipoTramite> {
    const tipo = await this.tipoTramiteRepository.findOne({
      where: { id, estado: 'ACTIVO', _deleted_at: IsNull() },
    });
    if (!tipo || tipo.grupo !== 'TRIBUTARIO') {
      throw new BadRequestException(
        'Seleccione un tipo activo del grupo TRIBUTARIO.',
      );
    }
    return tipo;
  }

  private async obtenerRequisito(id: string): Promise<Requisito> {
    const requisito = await this.requisitoRepository.findOne({
      where: { id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!requisito) {
      throw new BadRequestException(
        'Seleccione un requisito activo del catálogo.',
      );
    }
    return requisito;
  }

  async crear(
    dto: CreateRequisitoTributarioDto,
    idUsuario: string,
  ): Promise<RequisitoTributarioCreateResponse> {
    await this.obtenerTipoTributario(dto.tipo_tramite_id);
    const requisitoIds = [
      ...new Set(
        dto.requisito_ids ?? (dto.requisito_id ? [dto.requisito_id] : []),
      ),
    ];
    if (requisitoIds.length === 0) {
      throw new BadRequestException(
        'Seleccione al menos un requisito del catálogo.',
      );
    }
    if (dto.requisito_ids && dto.requisito_id) {
      throw new BadRequestException(
        'Envíe requisito_ids o requisito_id, no ambos.',
      );
    }

    const requisitos = await this.requisitoRepository.find({
      where: { id: In(requisitoIds), estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (requisitos.length !== requisitoIds.length) {
      throw new BadRequestException(
        'Uno o más requisitos no existen o están inactivos.',
      );
    }

    const existentes = await this.requisitoTributarioRepository.find({
      where: requisitoIds.map((requisitoId) => ({
        tipo_tramite_id: dto.tipo_tramite_id,
        requisito_id: requisitoId,
      })),
    });
    if (existentes.length > 0) {
      throw new ConflictException(
        'Uno o más requisitos seleccionados ya están asignados al tipo de trámite.',
      );
    }

    try {
      const guardadas =
        await this.requisitoTributarioRepository.manager.transaction(
          async (manager) => {
            const repositorio = manager.getRepository(RequisitoTributario);
            const entidades = requisitoIds.map((requisitoId, indice) =>
              repositorio.create({
                tipo_tramite_id: dto.tipo_tramite_id,
                requisito_id: requisitoId,
                orden: (dto.orden ?? 0) + indice,
                estado: 'ACTIVO',
                _user_created: idUsuario,
                usuario_creador: { id: idUsuario } as Usuario,
              }),
            );
            return repositorio.save(entidades);
          },
        );
      return {
        message: `${guardadas.length} requisito(s) tributario(s) registrado(s) correctamente.`,
        id: guardadas[0].id,
        ids: guardadas.map((requisito) => requisito.id),
        total: guardadas.length,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Uno o más requisitos seleccionados ya están asignados al tipo de trámite.',
        );
      }
      this.logger.error(
        `Error al crear requisito tributario. Tipo: ${dto.tipo_tramite_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryRequisitoTributarioDto,
  ): Promise<PaginatedResponse<RequisitoTributarioResponse>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const builder = this.requisitoTributarioRepository
      .createQueryBuilder('configuracion')
      .leftJoinAndSelect('configuracion.tipo_tramite', 'tipo_tramite')
      .leftJoinAndSelect('configuracion.requisito', 'requisito')
      .leftJoinAndSelect('configuracion.usuario_creador', 'usuario_creador')
      .leftJoinAndSelect(
        'configuracion.usuario_actualizador',
        'usuario_actualizador',
      );

    if (query.status && query.status !== 'TODOS') {
      builder.andWhere('configuracion.estado = :estado', {
        estado: query.status,
      });
    }
    if (query.tipo_tramite_id) {
      builder.andWhere('configuracion.tipo_tramite_id = :tipoId', {
        tipoId: query.tipo_tramite_id,
      });
    }
    if (query.requisito_id) {
      builder.andWhere('configuracion.requisito_id = :requisitoId', {
        requisitoId: query.requisito_id,
      });
    }
    if (query.search?.trim()) {
      builder.andWhere(
        '(tipo_tramite.nombre ILIKE :busqueda OR requisito.nombre ILIKE :busqueda OR requisito.codigo ILIKE :busqueda OR requisito.descripcion ILIKE :busqueda)',
        { busqueda: `%${query.search.trim()}%` },
      );
    }

    const orden = query.sortOrder ?? 'ASC';
    const ordenamiento: Record<string, string> = {
      orden: 'configuracion.orden',
      tipo_tramite_nombre: 'tipo_tramite.nombre',
      requisito_nombre: 'requisito.nombre',
      estado: 'configuracion.estado',
      createdAt: 'configuracion.createdAt',
    };
    const sortBy =
      ordenamiento[query.sortBy ?? 'orden'] ?? 'configuracion.orden';
    const [entidades, total] = await builder
      .orderBy(sortBy, orden)
      .addOrderBy('requisito.nombre', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    const totalPages = Math.ceil(total / limit);
    return {
      items: entidades.map(mapearRespuesta),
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

  async listarPorTipoTramite(
    tipo_tramite_id: string,
  ): Promise<RequisitoTributarioResponse[]> {
    await this.obtenerTipoTributario(tipo_tramite_id);
    const entidades = await this.requisitoTributarioRepository.find({
      where: {
        tipo_tramite_id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        tipo_tramite: true,
        requisito: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
      order: { orden: 'ASC', requisito: { nombre: 'ASC' } },
    });
    return entidades.map(mapearRespuesta);
  }

  /** Compatibilidad: los requisitos se configuran por tipo, no por subtipo. */
  async listarPorSubtipo(
    subtipo_tramite_id: string,
  ): Promise<RequisitoTributarioResponse[]> {
    const subtipo = await this.subtipoRepository.findOne({
      where: { id: subtipo_tramite_id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!subtipo) {
      throw new NotFoundException('No existe el subtipo de trámite indicado.');
    }
    return this.listarPorTipoTramite(subtipo.tipo_tramite_id);
  }

  async buscarPorId(id: string): Promise<RequisitoTributarioResponse> {
    const entidad = await this.requisitoTributarioRepository.findOne({
      where: { id },
      relations: {
        tipo_tramite: true,
        requisito: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });
    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito tributario solicitado.',
      );
    }
    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateRequisitoTributarioDto,
    idUsuario: string,
  ): Promise<RequisitoTributarioMessageResponse> {
    const entidad = await this.requisitoTributarioRepository.findOne({
      where: { id },
    });
    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito tributario solicitado.',
      );
    }
    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un requisito tributario inactivo.',
      );
    }

    const tipoNuevo = dto.tipo_tramite_id ?? entidad.tipo_tramite_id;
    const requisitoNuevo = dto.requisito_id ?? entidad.requisito_id;
    if (dto.tipo_tramite_id) await this.obtenerTipoTributario(tipoNuevo);
    if (dto.requisito_id) await this.obtenerRequisito(requisitoNuevo);

    if (
      tipoNuevo !== entidad.tipo_tramite_id ||
      requisitoNuevo !== entidad.requisito_id
    ) {
      const existente = await this.requisitoTributarioRepository.findOne({
        where: { tipo_tramite_id: tipoNuevo, requisito_id: requisitoNuevo },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException(
          'Ese requisito ya está asignado al tipo de trámite.',
        );
      }
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;
    try {
      await this.requisitoTributarioRepository.save(entidad);
      return { message: 'Requisito tributario actualizado correctamente.' };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ese requisito ya está asignado al tipo de trámite.',
        );
      }
      this.logger.error(
        `Error al actualizar requisito tributario. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<RequisitoTributarioMessageResponse> {
    const entidad = await this.requisitoTributarioRepository.findOne({
      where: { id },
    });
    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el requisito tributario solicitado.',
      );
    }

    const nuevoEstado = entidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    entidad.estado = nuevoEstado;
    entidad.deletedAt = nuevoEstado === 'INACTIVO' ? new Date() : null;
    entidad._user_delete = nuevoEstado === 'INACTIVO' ? idUsuario : null;
    entidad.usuario_eliminador =
      nuevoEstado === 'INACTIVO' ? ({ id: idUsuario } as Usuario) : null;
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;
    await this.requisitoTributarioRepository.save(entidad);
    return {
      message: `Requisito tributario ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente.`,
    };
  }
}
