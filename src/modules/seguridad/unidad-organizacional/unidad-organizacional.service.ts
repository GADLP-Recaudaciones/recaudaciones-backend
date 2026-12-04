import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { UnidadOrganizacional } from './entities/unidad-organizacional.entity';

import { CreateUnidadOrganizacionalDto } from './dto/create-unidad-organizacional.dto';
import { UpdateUnidadOrganizacionalDto } from './dto/update-unidad-organizacional.dto';
import { QueryUnidadOrganizacionalDto } from './dto/query-unidad-organizacional.dto';

import { mapearRespuesta } from './util/mapear-respuesta-unidad-organizacional.util';

import {
  UnidadOrganizacionalArbolResponse,
  UnidadOrganizacionalMessageResponse,
  UnidadOrganizacionalResponse,
} from './interface/unidad-organizacional-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from '../usuario/entities/usuario.entity';

@Injectable()
export class UnidadOrganizacionalService {
  private readonly logger = new Logger(UnidadOrganizacionalService.name);

    constructor(
    @InjectRepository(UnidadOrganizacional)
    private readonly unidadRepository: Repository<UnidadOrganizacional>,
  ) {}

  /** Valida que la unidad organizacional exista y esté activa. */
  async validarUnidadOrganizacional(id: string): Promise<void> {
    const unidad = await this.unidadRepository.findOne({
      where: { id, estado: 'ACTIVO', deletedAt: IsNull() },
    });

    if (!unidad) {
      throw new NotFoundException(
        'La unidad organizacional no existe o no se encuentra activa.',
      );
    }
  }

  /**
   * Valida que la unidad organizacional superior exista,
   * esté activa y no genere una dependencia circular.
   */
  async validarUnidadSuperior(
    unidadSuperiorId: string | null | undefined,
    unidadActualId?: string,
  ): Promise<UnidadOrganizacional | null> {
    if (!unidadSuperiorId) {
      return null;
    }

    if (unidadActualId && unidadSuperiorId === unidadActualId) {
      throw new BadRequestException(
        'Una unidad organizacional no puede ser superior de sí misma.',
      );
    }

    const unidadSuperior = await this.unidadRepository.findOne({
      where: {
        id: unidadSuperiorId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!unidadSuperior) {
      throw new NotFoundException(
        'La unidad organizacional superior no existe o no se encuentra activa.',
      );
    }

    // Validar que la jerarquía no genere ciclos.
    let unidadRecorrida: UnidadOrganizacional | null = unidadSuperior;

    while (unidadRecorrida) {
      if (unidadActualId && unidadRecorrida.id === unidadActualId) {
        throw new BadRequestException(
          'No se puede asignar una unidad dependiente como unidad superior.',
        );
      }

      if (!unidadRecorrida.unidad_superior_id) {
        break;
      }

      unidadRecorrida = await this.unidadRepository.findOne({
        where: {
          id: unidadRecorrida.unidad_superior_id,
          deletedAt: IsNull(),
        },
      });
    }

    return unidadSuperior;
  }

  /**
   * Crea una unidad organizacional.
   */
  async crear(
    dto: CreateUnidadOrganizacionalDto,
    idUsuario: string,
  ): Promise<UnidadOrganizacionalMessageResponse> {
    try {
      const existente = await this.unidadRepository.findOne({
        where: {
          codigo: dto.codigo,
          deletedAt: IsNull(),
        },
      });

      if (existente) {
        throw new ConflictException(
          'Ya existe una unidad organizacional con ese código.',
        );
      }

      const unidadSuperior = await this.validarUnidadSuperior(
        dto.unidad_superior_id,
      );

      const unidad = this.unidadRepository.create({
        codigo: dto.codigo,
        nombre: dto.nombre,
        tipo: dto.tipo,
        gestion: dto.gestion,
        estado: 'ACTIVO',
        unidad_superior_id: unidadSuperior?.id ?? null,
        unidad_superior: unidadSuperior,
        usuario_creador_id: idUsuario,
        createdAt: new Date(),
        updatedAt: null,
        deletedAt: null,
      });

      await this.unidadRepository.save(unidad);

      return {
        message: 'La unidad organizacional fue creada correctamente.',
      };
        } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una unidad organizacional con ese código.',
        );
      }

      this.logger.error(
        'Error al crear la unidad organizacional',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al crear la unidad organizacional.',
      );
    }
  }

  async listar(
    query: QueryUnidadOrganizacionalDto,
  ): Promise<PaginatedResponse<UnidadOrganizacionalResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status,
      search,
    } = query;

    // Validar rango de fechas.
    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    // Validar campo de ordenamiento.
    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'createdAt',
      codigo: 'codigo',
      nombre: 'nombre',
      tipo: 'tipo',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    // Construir filtros base.
    const whereBase: FindOptionsWhere<UnidadOrganizacional> = {
      deletedAt: IsNull(),
    };

    // Filtro por estado.
    if (status && status !== 'TODOS') {
      whereBase.estado = status;
    } else if (!status) {
      whereBase.estado = 'ACTIVO';
    }

    // Filtro por fechas.
    if (startDate) {
      whereBase.createdAt = MoreThanOrEqual(new Date(startDate));
    }

    if (endDate) {
      whereBase.createdAt = LessThanOrEqual(
        new Date(`${endDate}T23:59:59.999`),
      );
    }

    // Filtro de búsqueda por código o nombre.
    const where: FindOptionsWhere<UnidadOrganizacional>[] = search?.trim()
      ? [
          {
            ...whereBase,
            codigo: ILike(`%${search.trim()}%`),
          },
          {
            ...whereBase,
            nombre: ILike(`%${search.trim()}%`),
          },
        ]
      : [whereBase];

    // Paginación.
    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await this.unidadRepository.findAndCount({
        where,
        relations: {
          unidad_superior: true,
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: {
          [campoOrdenamiento]: sortOrder,
        },
        skip,
        take: limit,
      });

      // Mapear respuesta.
      const items: UnidadOrganizacionalResponse[] = registros.map((registro) =>
        mapearRespuesta(registro),
      );

      const totalPages = Math.ceil(total / limit);

      return {
        items,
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
        `Error al listar unidades organizacionales. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Busca una unidad organizacional por su identificador.
   */
  async buscarPorId(id: string): Promise<UnidadOrganizacionalResponse> {
    try {
      const unidad = await this.unidadRepository.findOne({
        where: {
          id,
          deletedAt: IsNull(),
        },
        relations: {
          unidad_superior: true,
          usuario_creador: true,
          usuario_actualizador: true,
        },
      });

      if (!unidad) {
        throw new NotFoundException(
          'La unidad organizacional no fue encontrada.',
        );
      }

      return mapearRespuesta(unidad);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        'Error al buscar la unidad organizacional',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al buscar la unidad organizacional.',
      );
    }
  }

  /**
   * Actualiza los datos de una unidad organizacional.
   */
  async actualizar(
    id: string,
    dto: UpdateUnidadOrganizacionalDto,
    idUsuario: string,
  ): Promise<UnidadOrganizacionalMessageResponse> {
    try {
      const unidad = await this.unidadRepository.findOne({
        where: {
          id,
          deletedAt: IsNull(),
        },
      });

      if (!unidad) {
        throw new NotFoundException(
          'La unidad organizacional no fue encontrada.',
        );
      }
        if (dto.gestion !== undefined) {
           unidad.gestion = dto.gestion;
        }

      // Validar que el código no esté registrado.
      if (dto.codigo !== undefined && dto.codigo !== unidad.codigo) {
        const existente = await this.unidadRepository.findOne({
          where: {
            codigo: dto.codigo,
            deletedAt: IsNull(),
          },
        });

        if (existente) {
          throw new ConflictException(
            'Ya existe una unidad organizacional con ese código.',
          );
        }
      }

      // Actualizar la relación jerárquica.
      if (dto.unidad_superior_id !== undefined) {
        const unidadSuperior = await this.validarUnidadSuperior(
          dto.unidad_superior_id,
          id,
        );

        unidad.unidad_superior = unidadSuperior;
        unidad.unidad_superior_id = unidadSuperior?.id ?? null;
      }

      // Actualizar atributos.
      if (dto.codigo !== undefined) {
        unidad.codigo = dto.codigo;
      }

      if (dto.nombre !== undefined) {
        unidad.nombre = dto.nombre;
      }

      if (dto.tipo !== undefined) {
        unidad.tipo = dto.tipo;
      }

            // Auditoría.
      unidad.usuario_actualizador_id = idUsuario;
      unidad.updatedAt = new Date();

      await this.unidadRepository.save(unidad);

      return {
        message: 'La unidad organizacional fue actualizada correctamente.',
      };
    } catch (error) {
      // FIX: preservar HttpException (NotFoundException, ConflictException, BadRequestException)
      // en lugar de convertirlas en 500.
      if (error instanceof HttpException) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una unidad organizacional con ese código.',
        );
      }

      this.logger.error(
        'Error al actualizar la unidad organizacional',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al actualizar la unidad organizacional.',
      );
    }
  }

  /**
   * Cambia el estado de una unidad organizacional.
   *
   * La inactivación no representa una eliminación lógica.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<UnidadOrganizacionalMessageResponse> {
    try {
      const unidad = await this.unidadRepository.findOne({
        where: {
          id,
          deletedAt: IsNull(),
        },
      });

      if (!unidad) {
        throw new NotFoundException(
          'La unidad organizacional no fue encontrada.',
        );
      }

      const nuevoEstado = unidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

      // No permitir inactivar unidades con dependientes activos.
      if (nuevoEstado === 'INACTIVO') {
        const dependientesActivos = await this.unidadRepository.count({
          where: {
            unidad_superior_id: id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
        });

        if (dependientesActivos > 0) {
          throw new BadRequestException(
            'No se puede inactivar la unidad porque tiene unidades dependientes activas.',
          );
        }
      }

      unidad.estado = nuevoEstado;
      unidad.usuario_actualizador_id = idUsuario;
      unidad.updatedAt = new Date();

      await this.unidadRepository.save(unidad);

      return {
        message: `La unidad organizacional fue ${
          nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
        } correctamente.`,
      };
    } catch (error) {
      // FIX: preservar HttpException (NotFoundException, BadRequestException)
      // en lugar de convertirlas en 500.
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.error(
        'Error al cambiar el estado de la unidad organizacional',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al cambiar el estado de la unidad organizacional.',
      );
    }
  }
  /**
   * Obtiene la unidad organizacional asociada a un usuario.
   *
   * La relación usuario <-> unidad organizacional es N:N y vive en la
   * tabla puente `seguridad.usuario_unidad_organizacional`. Se devuelve
   * la primera asignación activa encontrada.
   *
   * Se conserva este método para no romper el endpoint
   * `GET /unidad-organizacional/usuario/:idUsuario`.
   */
  async buscarPorUsuario(idUsuario: string): Promise<UnidadOrganizacional> {
    try {
      const unidad = await this.unidadRepository
        .createQueryBuilder('unidad')
        .innerJoin(
          'seguridad.usuario_unidad_organizacional',
          'asignacion',
          'asignacion.unidad_organizacional_id = unidad.id',
        )
        .leftJoinAndSelect('unidad.unidad_superior', 'unidad_superior')
        .where('asignacion.usuario_id = :idUsuario', { idUsuario })
        .andWhere('asignacion.estado = :estado', { estado: 'ACTIVO' })
        .andWhere('asignacion._deleted_at IS NULL')
        .andWhere('unidad.deletedAt IS NULL')
        .orderBy('asignacion._created_at', 'ASC')
        .getOne();

      if (!unidad) {
        throw new NotFoundException(
          'El usuario no pertenece a ninguna unidad organizacional.',
        );
      }

      return unidad;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al buscar la unidad organizacional del usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al buscar la unidad organizacional del usuario.',
      );
    }
  }

  async validarUnidadActiva(id: string): Promise<UnidadOrganizacional> {
    const unidad = await this.unidadRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
      },
    });

    if (!unidad) {
      throw new NotFoundException(
        'La unidad organizacional no existe o no está activa',
      );
    }

    return unidad;
  }

  // ==========================================================
  // ENDPOINTS ADICIONALES
  // ==========================================================

  /**
   * Devuelve la jerarquía completa de unidades organizacionales activas
   * en formato de árbol anidado. Útil para selects en cascada del wizard.
   */
  async obtenerArbol(): Promise<UnidadOrganizacionalArbolResponse[]> {
    const unidades = await this.unidadRepository.find({
      where: { estado: 'ACTIVO', deletedAt: IsNull() },
      order: { nombre: 'ASC' },
    });

    const mapNodos = new Map<string, UnidadOrganizacionalArbolResponse>();
    const raices: UnidadOrganizacionalArbolResponse[] = [];

    for (const unidad of unidades) {
      mapNodos.set(unidad.id, {
        id: unidad.id,
        codigo: unidad.codigo,
        nombre: unidad.nombre,
        tipo: unidad.tipo,
        gestion: unidad.gestion,
        unidad_superior_id: unidad.unidad_superior_id,
        hijos: [],
      });
    }

    for (const unidad of unidades) {
      const nodo = mapNodos.get(unidad.id);
      if (!nodo) continue;
      if (unidad.unidad_superior_id && mapNodos.has(unidad.unidad_superior_id)) {
        mapNodos.get(unidad.unidad_superior_id)!.hijos.push(nodo);
      } else {
        raices.push(nodo);
      }
    }

    return raices;
  }

  /**
   * Devuelve los hijos directos activos de una unidad organizacional.
   */
  async obtenerDependientes(
    id: string,
  ): Promise<UnidadOrganizacionalResponse[]> {
    await this.validarUnidadOrganizacional(id);

    const dependientes = await this.unidadRepository.find({
      where: {
        unidad_superior_id: id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        unidad_superior: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
      order: { nombre: 'ASC' },
    });

    return dependientes.map(mapearRespuesta);
  }

  /**
   * Devuelve la lista plana de unidades organizacionales activas
   * 
   */
  async listarActivas(): Promise<UnidadOrganizacionalResponse[]> {
    const unidades = await this.unidadRepository.find({
      where: { estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        unidad_superior: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
      order: { nombre: 'ASC' },
    });

        return unidades.map(mapearRespuesta);
  }

  /**
   * Valida un conjunto de unidades organizacionales.
   *
   * - Verifica que todas existan y estén ACTIVAS.
   * - Devuelve las entidades en el mismo orden en que llegaron los IDs
   *   (necesario para que el primer elemento sea la unidad principal).
   */
  async validarUnidadesActivas(
    ids: string[],
  ): Promise<UnidadOrganizacional[]> {
    if (ids.length === 0) {
      throw new BadRequestException(
        'Debe seleccionar al menos una unidad organizacional.',
      );
    }

    const unidades = await this.unidadRepository.find({
      where: {
        id: In(ids),
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (unidades.length !== ids.length) {
      throw new NotFoundException(
        'Una o varias unidades organizacionales no existen o no están activas.',
      );
    }

    // Respetar el orden recibido para que el primer id sea la principal.
    const mapa = new Map(unidades.map((u) => [u.id, u]));
    return ids.map((id) => mapa.get(id)!).filter(Boolean);
  }
}