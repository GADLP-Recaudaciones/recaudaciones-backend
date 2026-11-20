import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { Brackets, Repository } from 'typeorm';

import { randomUUID } from 'crypto';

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
      id: randomUUID(),
      nombre: dto.nombre,
      descripcion: dto.descripcion ?? null,
      estado: 'ACTIVO',
      createdAt: new Date(),
      updatedAt: null,
      deletedAt: null,
      usuario_creador: { id: idUsuario },
      usuario_actualizador: null,
      usuario_eliminador: null,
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

    // Campos permitidos para ordenar.
    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'arancel.createdAt',
      nombre: 'arancel.nombre',
      estado: 'arancel.estado',
      updatedAt: 'arancel.updatedAt',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    const skip = (page - 1) * limit;

    try {
      const qb = this.arancelGeneralRepository
        .createQueryBuilder('arancel')
        .leftJoinAndSelect('arancel.usuario_creador', 'creador')
        .leftJoinAndSelect('arancel.usuario_actualizador', 'actualizador')
        .leftJoinAndSelect('arancel.usuario_eliminador', 'eliminador');

      // Filtro por estado.
      if (status === 'ACTIVO') {
        qb.andWhere('arancel.estado = :status', {
          status: 'ACTIVO',
        });
        qb.andWhere('arancel.deletedAt IS NULL');
      } else if (status === 'INACTIVO') {
        qb.andWhere('arancel.estado = :status', {
          status: 'INACTIVO',
        });
      } else if (!status) {
        qb.andWhere('arancel.estado = :status', {
          status: 'ACTIVO',
        });
        qb.andWhere('arancel.deletedAt IS NULL');
      }

      // Cuando status es TODOS no se aplica filtro de estado.

      // Búsqueda general por nombre y descripción.
      if (search?.trim()) {
        qb.andWhere(
          new Brackets((subQuery) => {
            subQuery
              .where('LOWER(arancel.nombre) LIKE LOWER(:search)', {
                search: `%${search.trim()}%`,
              })
              .orWhere(
                "LOWER(COALESCE(arancel.descripcion, '')) LIKE LOWER(:search)",
                {
                  search: `%${search.trim()}%`,
                },
              );
          }),
        );
      }

      // Filtro por fecha inicial.
      if (startDate) {
        qb.andWhere('arancel.createdAt >= :startDate', {
          startDate: new Date(`${startDate}T00:00:00`),
        });
      }

      // Filtro por fecha final, incluyendo todo el día.
      if (endDate) {
        const fechaFinal = new Date(`${endDate}T00:00:00`);
        fechaFinal.setDate(fechaFinal.getDate() + 1);

        qb.andWhere('arancel.createdAt < :endDate', {
          endDate: fechaFinal,
        });
      }

      const [registros, total] = await qb
        .orderBy(campoOrdenamiento, sortOrder)
        .skip(skip)
        .take(limit)
        .getManyAndCount();

      const items: ArancelGeneralResponse[] = registros.map((registro) =>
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

  // BUSCAR ARANCEL GENERAL POR ID
  async buscarPorId(id: string): Promise<ArancelGeneralResponse> {
    const arancel = await this.arancelGeneralRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        usuario_eliminador: true,
      },
    });

    if (!arancel) {
      throw new NotFoundException(
        'No existe un arancel general con ese identificador',
      );
    }

    this.logger.log(`Arancel general encontrado. ID: ${id}`);

    return mapearRespuesta(arancel);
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

    // Impide modificar registros inactivos o eliminados.
    if (arancel.estado !== 'ACTIVO' || arancel.deletedAt) {
      throw new ConflictException(
        'No se puede actualizar un arancel general inactivo',
      );
    }

    // Aplica únicamente los campos recibidos.
    Object.assign(arancel, dto);

    // Actualiza los datos de auditoría.
    arancel.usuario_actualizador = { id: idUsuario } as Usuario;
    arancel.updatedAt = new Date();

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
      // Registrar la baja lógica.
      arancel.usuario_eliminador = { id: idUsuario } as Usuario;
      arancel.deletedAt = new Date();
    } else {
      // Reactivar y limpiar los datos de eliminación.
      arancel.usuario_eliminador = null;
      arancel.deletedAt = null;

      arancel.usuario_actualizador = { id: idUsuario } as Usuario;
      arancel.updatedAt = new Date();
    }

    try {
      await this.arancelGeneralRepository.save(arancel);

      return {
        message: `Arancel general ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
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
}
