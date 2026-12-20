/**
 * Módulo: Catálogo - Sucursal
 * Archivo: sucursal.service.ts
 *
 * Lógica de negocio para administrar las sucursales.
 */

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
  And,
  FindOptionsWhere,
  ILike,
  IsNull,
  LessThan,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { Sucursal } from './entities/sucursal.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { CreateSucursalDto } from './dto/create-sucursal.dto';
import { UpdateSucursalDto } from './dto/update-sucursal.dto';
import { QuerySucursalDto } from './dto/query-sucursal.dto';

import {
  SucursalMessageResponse,
  SucursalResponse,
} from './interface/sucursal-response.interface';
import { mapearRespuesta } from './util/map-response-sucursal.util';

import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

@Injectable()
export class SucursalService {
  private readonly logger = new Logger(SucursalService.name);

  constructor(
    @InjectRepository(Sucursal)
    private readonly sucursalRepository: Repository<Sucursal>,
  ) {}

  /** Registra una nueva sucursal. */
  async crear(
    dto: CreateSucursalDto,
    idUsuario: string,
  ): Promise<SucursalMessageResponse> {
    const existe = await this.sucursalRepository.findOne({
      where: { nombre: dto.nombre },
    });

    if (existe) {
      throw new ConflictException('Ya existe una sucursal con ese nombre');
    }

    const sucursal = this.sucursalRepository.create({
      ...dto,
      _user_created_relacion: { id: idUsuario } as Usuario,
    });

    try {
      await this.sucursalRepository.save(sucursal);
      return { message: 'Sucursal registrada correctamente' };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe una sucursal con ese nombre');
      }

      this.logger.error(
        `Error al crear sucursal. Nombre: ${dto.nombre}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'No se pudo guardar el registro',
      );
    }
  }

  /** Lista sucursales con filtros y paginación. */
  async listar(
    query: QuerySucursalDto,
  ): Promise<PaginatedResponse<SucursalResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      nombre,
      status,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );
    }

    const camposOrdenamiento: Record<string, keyof Sucursal> = {
      createdAt: 'createdAt',
      nombre: 'nombre',
      estado: 'estado',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Sucursal> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (startDate && endDate) {
      filtros.createdAt = And(
        MoreThanOrEqual(new Date(`${startDate}T00:00:00.000`)),
        LessThan(
          new Date(new Date(`${endDate}T00:00:00.000`).getTime() + 86400000),
        ),
      );
    } else if (startDate) {
      filtros.createdAt = MoreThanOrEqual(
        new Date(`${startDate}T00:00:00.000`),
      );
    } else if (endDate) {
      filtros.createdAt = LessThan(
        new Date(new Date(`${endDate}T00:00:00.000`).getTime() + 86400000),
      );
    }

    const condiciones: FindOptionsWhere<Sucursal>[] = [];

    if (search?.trim()) {
      const termino = `%${search.trim()}%`;
      condiciones.push(
        { ...filtros, nombre: ILike(termino) },
        { ...filtros, descripcion: ILike(termino) },
        { ...filtros, direccion: ILike(termino) },
      );
    } else if (nombre?.trim()) {
      condiciones.push({ ...filtros, nombre: ILike(`%${nombre.trim()}%`) });
    } else {
      condiciones.push(filtros);
    }

    try {
      const [sucursales, total] = await this.sucursalRepository.findAndCount({
        where: condiciones,
        relations: {
          _user_created_relacion: true,
          _user_update_relacion: true,
        },
        order: {
          [campoOrdenamiento]: sortOrder ?? 'DESC',
        },
        skip: (page - 1) * limit,
        take: limit,
      });

      const totalPages = Math.ceil(total / limit);

      return {
        items: sucursales.map((sucursal) => mapearRespuesta(sucursal)),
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
        `Error al listar sucursales. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  /** Lista sucursales activas sin paginar (para selects). */
  async listarActivas(): Promise<SucursalResponse[]> {
    const sucursales = await this.sucursalRepository.find({
      where: { estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
      order: { nombre: 'ASC' },
    });
    return sucursales.map((sucursal) => mapearRespuesta(sucursal));
  }

  /** Busca una sucursal por su identificador. */
  async buscarPorId(id: string): Promise<SucursalResponse> {
    const sucursal = await this.sucursalRepository.findOne({
      where: { id },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
    });

    if (!sucursal) {
      throw new NotFoundException('No existe una sucursal con ese Id');
    }

    return mapearRespuesta(sucursal);
  }

  /** Busca una sucursal activa por nombre. */
  async buscarPorNombre(nombre: string): Promise<SucursalResponse> {
    const sucursal = await this.sucursalRepository.findOne({
      where: {
        nombre,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
    });

    if (!sucursal) {
      throw new NotFoundException(
        'No existe una sucursal activa para ese nombre',
      );
    }

    return mapearRespuesta(sucursal);
  }

  /** Actualiza parcialmente una sucursal. */
  async actualizar(
    id: string,
    dto: UpdateSucursalDto,
    idUsuario: string,
  ): Promise<SucursalMessageResponse> {
    const sucursal = await this.sucursalRepository.findOne({
      where: { id },
    });

    if (!sucursal) {
      throw new NotFoundException('No se encontró la sucursal solicitada');
    }

    if (sucursal.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar una sucursal inactiva.',
      );
    }

    if (dto.nombre && dto.nombre !== sucursal.nombre) {
      const existe = await this.sucursalRepository.findOne({
        where: { nombre: dto.nombre },
      });
      if (existe) {
        throw new ConflictException('Ya existe una sucursal con ese nombre');
      }
    }

    Object.assign(sucursal, dto);
    sucursal.updatedAt = new Date();
    sucursal._user_update = idUsuario;
    sucursal._user_update_relacion = { id: idUsuario } as Usuario;

    try {
      await this.sucursalRepository.save(sucursal);
      return { message: 'Sucursal actualizada correctamente.' };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe una sucursal con ese nombre');
      }

      this.logger.error(
        `Error al actualizar sucursal. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  /** Cambia el estado de una sucursal entre ACTIVO e INACTIVO. */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<SucursalMessageResponse> {
    const sucursal = await this.sucursalRepository.findOne({
      where: { id },
    });

    if (!sucursal) {
      throw new NotFoundException('No existe una sucursal con esa identificación');
    }

    const estadoAnterior = sucursal.estado;
    const nuevoEstado = sucursal.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    sucursal.estado = nuevoEstado;
    if (nuevoEstado === 'INACTIVO') {
      sucursal._user_delete = idUsuario;
      sucursal.deletedAt = new Date();
      sucursal._user_update = null;
      sucursal.updatedAt = null;
    } else {
      sucursal._user_update = idUsuario;
      sucursal.updatedAt = new Date();
      sucursal._user_delete = null;
      sucursal.deletedAt = null;
    }

    try {
      await this.sucursalRepository.save(sucursal);
      return { message: 'Estado de la sucursal cambiado correctamente' };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de la sucursal. ID: ${id}, Estado anterior: ${estadoAnterior}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del registro',
      );
    }
  }

  /** Valida que una sucursal exista y esté ACTIVA. */
  async validarSucursal(sucursal_id: string): Promise<void> {
    const sucursal = await this.sucursalRepository.findOne({
      where: { id: sucursal_id },
    });

    if (!sucursal) {
      throw new NotFoundException('No se encontró la sucursal solicitada.');
    }

    if (sucursal.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'La sucursal seleccionada se encuentra inactiva.',
      );
    }
  }
}