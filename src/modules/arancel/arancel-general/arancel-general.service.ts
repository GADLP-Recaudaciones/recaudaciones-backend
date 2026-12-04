import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Between, FindOptionsWhere, ILike, IsNull, Repository } from 'typeorm';

import { ArancelGeneral } from './entities/arancel-general.entity';

import { CreateArancelGeneralDto } from './dto/create-arancel-general.dto';
import { UpdateArancelGeneralDto } from './dto/update-arancel-general.dto';
import { QueryArancelGeneralDto } from './dto/query-arancel-general.dto';

import {
  ArancelGeneralResponse,
  ArancelGeneralMessageResponse,
} from './interface/arancel-general-response.interface';

import { mapearRespuesta } from './util/map-response-arancel-general.util';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { mapearArancelCompleto } from './util/map-response-arancel-general-detalle.util';
import { ArancelGeneralCompletoResponse } from './interface/arancel-general-detalle-response.interface';

@Injectable()
export class ArancelGeneralService {
  private readonly logger = new Logger(ArancelGeneralService.name);

  constructor(
    @InjectRepository(ArancelGeneral)
    private readonly arancelGeneralRepository: Repository<ArancelGeneral>,
  ) {}

  // REGISTRAR ARANCEL GENERAL
  async crear(
    dto: CreateArancelGeneralDto,
    idUsuario: string,
  ): Promise<ArancelGeneralMessageResponse> {
    const arancel = this.arancelGeneralRepository.create({
      unidad_ejecutora_id: dto.unidad_ejecutora_id,

      nombre: dto.nombre,
      descripcion: dto.descripcion ?? null,
      estado: 'ACTIVO',
      codigo: dto.codigo,

      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,

      _user_created: idUsuario,
      _user_created_relacion: { id: idUsuario } as Usuario,

      _user_update: null,
      _user_update_relacion: null,

      _user_delete: null,
      _user_delete_relacion: null,
    });

    try {
      await this.arancelGeneralRepository.save(arancel);

      return {
        message: 'Arancel general registrado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un registro con los datos proporcionados',
        );
      }

      this.logger.error(
        `Error al crear arancel general. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo guardar el arancel general',
      );
    }
  }

  // LISTAR ARANCELES GENERALES
  async listar(
    query: QueryArancelGeneralDto,
  ): Promise<PaginatedResponse<ArancelGeneralResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status,
      search,
      unidad_ejecutora_id,
      nombre,
      codigo,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    const camposOrdenamiento: Record<string, keyof ArancelGeneral> = {
      _created_at: '_created_at',
      nombre: 'nombre',
      codigo: 'codigo',
      estado: 'estado',
      _updated_at: '_updated_at',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    const skip = (page - 1) * limit;

    try {
      const where: FindOptionsWhere<ArancelGeneral>[] = [];

      const condicionesBase: FindOptionsWhere<ArancelGeneral> = {};

      // FILTRO POR ESTADO
      if (status === 'ACTIVO') {
        condicionesBase.estado = 'ACTIVO';
        condicionesBase._deleted_at = IsNull();
      } else if (status === 'INACTIVO') {
        condicionesBase.estado = 'INACTIVO';
      }

      // FILTRO POR UNIDAD EJECUTORA
      if (unidad_ejecutora_id) {
        condicionesBase.unidad_ejecutora_id = unidad_ejecutora_id;
      }

      // FILTRO POR FECHAS
      if (startDate || endDate) {
        const fechaInicio = startDate
          ? new Date(`${startDate}T00:00:00`)
          : new Date('1970-01-01T00:00:00');

        const fechaFin = endDate
          ? new Date(`${endDate}T23:59:59.999`)
          : new Date('9999-12-31T23:59:59.999');

        condicionesBase._created_at = Between(fechaInicio, fechaFin);
      }

      // FILTRO POR NOMBRE
      if (nombre?.trim()) {
        condicionesBase.nombre = ILike(`%${nombre.trim()}%`);
      }

      // FILTRO POR CÓDIGO
      if (codigo?.trim()) {
        condicionesBase.codigo = ILike(`%${codigo.trim()}%`);
      }

      // BÚSQUEDA GENERAL
      if (search?.trim()) {
        const termino = `%${search.trim()}%`;

        where.push(
          {
            ...condicionesBase,
            nombre: ILike(termino),
          },
          {
            ...condicionesBase,
            codigo: ILike(termino),
          },
          {
            ...condicionesBase,
            descripcion: ILike(termino),
          },
          {
            ...condicionesBase,
            detalles: {
              nro_arancel: ILike(termino),
              _deleted_at: IsNull(),
            },
          },
        );
      } else {
        where.push(condicionesBase);
      }

      // CONSULTAR REGISTROS
      const [registros, total] =
        await this.arancelGeneralRepository.findAndCount({
          where,
          relations: {
            unidad_ejecutora: {
              tipo_arancel: true,
            },
            _user_created_relacion: true,
            _user_update_relacion: true,
            _user_delete_relacion: true,
          },
          order: {
            [campoOrdenamiento]: sortOrder,
          },
          skip,
          take: limit,
        });

      // MAPEAR RESPUESTA
      const items = registros.map((registro) => mapearRespuesta(registro));

      // PAGINACIÓN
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
    } catch (error: unknown) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Error al listar aranceles generales. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener los aranceles generales',
      );
    }
  }

  // BUSCAR ARANCEL GENERAL POR ID CON SUS DETALLES
  async BuscarPorId(
    id: string,
    search?: string,
  ): Promise<ArancelGeneralCompletoResponse> {
    try {
      const arancel = await this.arancelGeneralRepository.findOne({
        where: {
          id,
          _deleted_at: IsNull(),
        },
        relations: {
          unidad_ejecutora: {
            tipo_arancel: true,
          },
          detalles: {
            tarifas: true,
            requisitos: {
              requisito: true,
            },
            hijos: {
              hijo: {
                tarifas: true,
              },
            },
            padres: {
              padre: {
                tarifas: true,
              },
            },
          },
        },
      });

      if (!arancel) {
        throw new NotFoundException('No se encontró el arancel general');
      }

      let detalles = (arancel.detalles ?? []).filter(
        (detalle) => detalle._deleted_at === null,
      );

      // FILTRAR POR SEARCH
      if (search?.trim()) {
        const termino = search.trim().toLowerCase();

        detalles = detalles.filter((detalle) => {
          const campos = [
            detalle.nro_arancel,
            detalle.grupo,
            detalle.descripcion,
          ];

          return campos.some((campo) => campo?.toLowerCase().includes(termino));
        });
      }

      arancel.detalles = detalles;

      return mapearArancelCompleto(arancel);
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al buscar arancel general. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo obtener el arancel general',
      );
    }
  }

  // ACTUALIZAR ARANCEL GENERAL
  async actualizar(
    id: string,
    dto: UpdateArancelGeneralDto,
    idUsuario: string,
  ): Promise<ArancelGeneralMessageResponse> {
    const arancel = await this.arancelGeneralRepository.findOne({
      where: { id },
    });

    if (!arancel) {
      throw new NotFoundException(
        'No existe un arancel general con ese identificador',
      );
    }

    if (arancel.estado !== 'ACTIVO' || arancel._deleted_at) {
      throw new ConflictException(
        'No se puede actualizar un arancel general inactivo',
      );
    }

    Object.assign(arancel, dto);

    arancel._user_update = idUsuario;
    arancel._user_update_relacion = {
      id: idUsuario,
    } as Usuario;

    arancel._updated_at = new Date();

    try {
      await this.arancelGeneralRepository.save(arancel);

      return {
        message: 'Arancel general actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un registro con los datos proporcionados',
        );
      }

      this.logger.error(
        `Error al actualizar arancel general. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el arancel general',
      );
    }
  }

  // CAMBIAR ESTADO DEL ARANCEL GENERAL
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelGeneralMessageResponse> {
    const arancel = await this.arancelGeneralRepository.findOne({
      where: { id },
    });

    if (!arancel) {
      throw new NotFoundException(
        'No existe un arancel general con ese identificador',
      );
    }

    const nuevoEstado = arancel.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    arancel.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      arancel._user_delete = idUsuario;
      arancel._user_delete_relacion = {
        id: idUsuario,
      } as Usuario;

      arancel._deleted_at = new Date();
    } else {
      arancel._user_delete = null;
      arancel._user_delete_relacion = null;
      arancel._deleted_at = null;

      arancel._user_update = idUsuario;
      arancel._user_update_relacion = {
        id: idUsuario,
      } as Usuario;

      arancel._updated_at = new Date();
    }

    try {
      await this.arancelGeneralRepository.save(arancel);

      return {
        message: `Arancel general ${
          nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
        } correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del arancel general. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del arancel general',
      );
    }
  }
  async listarPorUnidadesOrganizacionales(
    unidadesOrganizacionalesIds: string[],
  ): Promise<ArancelGeneral[]> {
    if (!unidadesOrganizacionalesIds?.length) {
      return [];
    }

    return this.arancelGeneralRepository
      .createQueryBuilder('arancel')
      .innerJoin('arancel.unidad_ejecutora', 'unidadEjecutora')
      .where('unidadEjecutora.unidad_organizacional_id IN (:...ids)', {
        ids: unidadesOrganizacionalesIds,
      })
      .andWhere('arancel.estado = :estado', {
        estado: 'ACTIVO',
      })
      .andWhere('arancel._deleted_at IS NULL')
      .orderBy('arancel.nombre', 'ASC')
      .getMany();
  }
}
