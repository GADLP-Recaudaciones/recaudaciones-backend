import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { Brackets, IsNull, Repository } from 'typeorm';

import { randomUUID } from 'crypto';

import { TipoArancel } from './entities/tipo-arancel.entity';

import { CreateTipoArancelDto } from './dto/create-tipo-arancel.dto';
import { UpdateTipoArancelDto } from './dto/update-tipo-arancel.dto';
import { QueryTipoArancelDto } from './dto/query-tipo-arancel.dto';

import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';

import { mapearRespuesta } from './util/map-response-tipo-arancel.util';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import {
  TipoArancelMessageResponse,
  TipoArancelResponse,
} from './interfaces/tipo-arancel-response.interface';
import { generarCodigo } from './util/generar-codigo.util';

@Injectable()
export class TipoArancelService {
  private readonly logger = new Logger(TipoArancelService.name);

  constructor(
    @InjectRepository(TipoArancel)
    private readonly tipoArancelRepository: Repository<TipoArancel>,
  ) {}

  async crear(
    dto: CreateTipoArancelDto,
    idUsuario: string,
  ): Promise<TipoArancelMessageResponse> {
    const codigo = generarCodigo(dto.nombre, dto.tipo);

    const existe = await this.tipoArancelRepository.findOne({
      where: { codigo },
    });

    if (existe) {
      throw new ConflictException(
        'Ya existe un tipo de arancel con el mismo nombre y tipo',
      );
    }

    const tipoArancel = this.tipoArancelRepository.create({
      id: randomUUID(),
      ...dto,
      codigo,
      estado: 'ACTIVO',
      createdAt: new Date(),
      usuario_creador: { id: idUsuario },
    });

    try {
      await this.tipoArancelRepository.save(tipoArancel);

      return {
        message: `Tipo de arancel registrado correctamente. Código: ${codigo}`,
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un tipo de arancel con el mismo nombre y tipo',
        );
      }

      this.logger.error(
        `Error al crear tipo de arancel. Código: ${codigo}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo guardar el registro');
    }
  }

  // LISTAR
  async listar(
    query: QueryTipoArancelDto,
  ): Promise<PaginatedResponse<TipoArancelResponse>> {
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

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'ta.createdAt',
      codigo: 'ta.codigo',
      nombre: 'ta.nombre',
      tipo: 'ta.tipo',
      grupo: 'ta.grupo',
      estado: 'ta.estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const queryBuilder = this.tipoArancelRepository
      .createQueryBuilder('ta')
      .leftJoinAndSelect('ta.usuario_creador', 'usuario_creador')
      .leftJoinAndSelect('ta.usuario_actualizador', 'usuario_actualizador')
      .leftJoinAndSelect('ta.usuario_eliminador', 'usuario_eliminador');

    // Registros no eliminados lógicamente
    queryBuilder.andWhere('ta.deletedAt IS NULL');

    // Filtro por estado
    if (status && status !== 'TODOS') {
      queryBuilder.andWhere('ta.estado = :status', { status });
    } else if (!status) {
      queryBuilder.andWhere('ta.estado = :status', {
        status: 'ACTIVO',
      });
    }

    // Búsqueda general
    if (search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('ta.codigo ILIKE :search', {
            search: `%${search}%`,
          })
            .orWhere('ta.nombre ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('ta.tipo ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('ta.grupo ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
    }

    // Filtro por fecha inicial
    if (startDate) {
      queryBuilder.andWhere('ta.createdAt >= :startDate', {
        startDate: new Date(`${startDate}T00:00:00.000Z`),
      });
    }

    // Filtro por fecha final
    if (endDate) {
      queryBuilder.andWhere('ta.createdAt < :endDate', {
        endDate: new Date(
          new Date(`${endDate}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000,
        ),
      });
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await queryBuilder
        .orderBy(campoOrdenamiento, sortOrder)
        .skip(skip)
        .take(limit)
        .getManyAndCount();

      const items = registros.map((registro) => mapearRespuesta(registro));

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
        `Error al listar tipos de arancel. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron listar los tipos de arancel',
      );
    }
  }

  // BUSCAR POR ID
  async buscarPorId(id: string): Promise<TipoArancelResponse> {
    const tipoArancel = await this.tipoArancelRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        usuario_eliminador: true,
      },
    });

    if (!tipoArancel) {
      throw new NotFoundException(
        'No existe un tipo de arancel con ese identificador',
      );
    }

    return mapearRespuesta(tipoArancel);
  }

  // BUSCAR POR CÓDIGO
  async buscarPorCodigo(codigo: string): Promise<TipoArancelResponse> {
    const tipoArancel = await this.tipoArancelRepository.findOne({
      where: {
        codigo,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        usuario_eliminador: true,
      },
    });

    if (!tipoArancel) {
      throw new NotFoundException(
        'No existe un tipo de arancel activo con ese código',
      );
    }

    return mapearRespuesta(tipoArancel);
  }

  async actualizar(
    id: string,
    dto: UpdateTipoArancelDto,
    idUsuario: string,
  ): Promise<TipoArancelMessageResponse> {
    const tipoArancel = await this.tipoArancelRepository.findOne({
      where: { id },
    });

    if (!tipoArancel) {
      throw new NotFoundException(
        'No existe un tipo de arancel con ese identificador',
      );
    }

    if (tipoArancel.estado !== 'ACTIVO' || tipoArancel.deletedAt) {
      throw new ConflictException(
        'No se puede actualizar un tipo de arancel inactivo',
      );
    }

    const nombre = dto.nombre ?? tipoArancel.nombre;
    const tipo = dto.tipo ?? tipoArancel.tipo;

    // Regenerar código automáticamente.
    const codigo = generarCodigo(nombre, tipo);

    const codigoDuplicado = await this.tipoArancelRepository.findOne({
      where: { codigo },
    });

    if (codigoDuplicado && codigoDuplicado.id !== id) {
      throw new ConflictException(
        'Ya existe otro tipo de arancel con el mismo nombre y tipo',
      );
    }

    Object.assign(tipoArancel, {
      ...dto,
      codigo,
      updatedAt: new Date(),
      usuario_actualizador: { id: idUsuario } as Usuario,
    });

    try {
      await this.tipoArancelRepository.save(tipoArancel);

      return {
        message: 'Tipo de arancel actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe otro tipo de arancel con el mismo nombre y tipo',
        );
      }

      this.logger.error(
        `Error al actualizar tipo de arancel. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el registro',
      );
    }
  }

  // CAMBIAR ESTADO
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<TipoArancelMessageResponse> {
    const tipoArancel = await this.tipoArancelRepository.findOne({
      where: { id },
    });

    if (!tipoArancel) {
      throw new NotFoundException(
        'No existe un tipo de arancel con ese identificador',
      );
    }

    const nuevoEstado = tipoArancel.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    tipoArancel.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      tipoArancel.deletedAt = new Date();
      tipoArancel.usuario_eliminador = { id: idUsuario } as Usuario;
      tipoArancel.usuario_actualizador = null;
      tipoArancel.updatedAt = null;
    } else {
      tipoArancel.deletedAt = null;
      tipoArancel.usuario_eliminador = null;
      tipoArancel.usuario_actualizador = { id: idUsuario } as Usuario;
      tipoArancel.updatedAt = new Date();
    }

    try {
      await this.tipoArancelRepository.save(tipoArancel);

      return {
        message: `Tipo de arancel ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del tipo de arancel. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del registro',
      );
    }
  }
}
