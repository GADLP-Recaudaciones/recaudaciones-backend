import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Between,
  FindOptionsWhere,
  ILike,
  IsNull,
  LessThan,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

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
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_created_relacion: { id: idUsuario } as Usuario,
      _user_update: null,
      _user_delete: null,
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

  async listar(
    query: QueryTipoArancelDto,
  ): Promise<PaginatedResponse<TipoArancelResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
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

    const camposOrdenamiento = [
      '_created_at',
      'codigo',
      'nombre',
      'tipo',
      'grupo',
      'estado',
    ];

    if (!camposOrdenamiento.includes(sortBy)) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    // Mapear la clave pública de ordenamiento a la columna real del entity.
    const campoOrdenamiento = sortBy === 'createdAt' ? '_created_at' : sortBy;

    const where: FindOptionsWhere<TipoArancel>[] = [];

    // Filtro por estado
    const estadoWhere: FindOptionsWhere<TipoArancel> = {};

    if (status && status !== 'TODOS') {
      estadoWhere.estado = status;
    } else if (!status) {
      estadoWhere.estado = 'ACTIVO';
    }

    // Filtro por fechas (columna real _created_at)
    if (startDate && endDate) {
      estadoWhere._created_at = Between(
        new Date(`${startDate}T00:00:00.000Z`),
        new Date(`${endDate}T23:59:59.999Z`),
      );
    } else if (startDate) {
      estadoWhere._created_at = MoreThanOrEqual(
        new Date(`${startDate}T00:00:00.000Z`),
      );
    } else if (endDate) {
      estadoWhere._created_at = LessThan(
        new Date(
          new Date(`${endDate}T00:00:00.000Z`).getTime() + 24 * 60 * 60 * 1000,
        ),
      );
    }

    // Búsqueda general
    if (search) {
      where.push(
        { ...estadoWhere, codigo: ILike(`%${search}%`) },
        { ...estadoWhere, nombre: ILike(`%${search}%`) },
        { ...estadoWhere, tipo: ILike(`%${search}%`) },
        { ...estadoWhere, grupo: ILike(`%${search}%`) },
      );
    } else {
      where.push(estadoWhere);
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await this.tipoArancelRepository.findAndCount({
        where,
        relations: {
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
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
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
        _deleted_at: IsNull(),
      },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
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

    if (tipoArancel.estado !== 'ACTIVO' || tipoArancel._deleted_at) {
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
      _updated_at: new Date(),
      _user_update: idUsuario,
      _user_update_relacion: { id: idUsuario } as Usuario,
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
      tipoArancel._deleted_at = new Date();
      tipoArancel._user_delete = idUsuario;
      tipoArancel._user_delete_relacion = {
        id: idUsuario,
      } as Usuario;
      tipoArancel._user_update = null;
      tipoArancel._user_update_relacion = null;
      tipoArancel._updated_at = null;
    } else {
      tipoArancel._deleted_at = null;
      tipoArancel._user_delete = null;
      tipoArancel._user_delete_relacion = null;
      tipoArancel._user_update = idUsuario;
      tipoArancel._user_update_relacion = {
        id: idUsuario,
      } as Usuario;
      tipoArancel._updated_at = new Date();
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
