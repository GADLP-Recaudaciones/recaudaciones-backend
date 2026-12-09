import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, IsNull, Repository } from 'typeorm';

import { Inmueble } from './entities/inmueble.entity';
import { CreateInmuebleDto } from './dto/create-inmueble.dto';
import { UpdateInmuebleDto } from './dto/update-inmueble.dto';
import { QueryInmuebleDto } from './dto/query-inmueble.dto';
import {
  InmuebleCreateResponse,
  InmuebleMessageResponse,
  InmuebleResponse,
} from './interface/inmueble-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-inmueble.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { Municipio } from 'src/modules/catalogo/municipio/entities/municipio.entity';

/**
 * Módulo: Tributaria - Inmueble
 * Archivo: inmueble.service.ts
 * Descripción:
 * Lógica de negocio para gestionar inmuebles.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class InmuebleService {
  private readonly logger = new Logger(InmuebleService.name);

  constructor(
    @InjectRepository(Inmueble)
    private readonly inmuebleRepository: Repository<Inmueble>,
    @InjectRepository(Municipio)
    private readonly municipioRepository: Repository<Municipio>,
  ) {}

  async crear(
    dto: CreateInmuebleDto,
    idUsuario: string,
  ): Promise<InmuebleCreateResponse> {
    if (dto.municipio_id) await this.validarMunicipioActivo(dto.municipio_id);
    const numero = dto.numero_inmueble.trim().toUpperCase();
    const existente = await this.inmuebleRepository.findOne({ where: { numero_inmueble: numero } });
    if (existente) {
      throw new ConflictException('Ya existe un inmueble con ese número.');
    }
    const entidad = this.inmuebleRepository.create({
      ...dto,
      municipio: dto.municipio_id ? ({ id: dto.municipio_id } as Municipio) : null,
      numero_inmueble: numero,
      latitud: dto.latitud == null ? dto.latitud : String(dto.latitud),
      longitud: dto.longitud == null ? dto.longitud : String(dto.longitud),
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.inmuebleRepository.save(entidad);
      return {
        message: 'Inmueble registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe un inmueble con ese número.');
      }
      this.logger.error(
        `Error al crear inmueble. Código catastral: ${dto.codigo_catastral ?? 'N/A'}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryInmuebleDto,
  ): Promise<PaginatedResponse<InmuebleResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      numero_inmueble,
      codigo_catastral,
      gestion_catastro,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Inmueble> = {
      createdAt: 'createdAt',
      direccion: 'direccion',
      gestion_catastro: 'gestion_catastro',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Inmueble> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (codigo_catastral) {
      filtros.codigo_catastral = codigo_catastral;
    }

    if (numero_inmueble?.trim()) {
      filtros.numero_inmueble = ILike(numero_inmueble.trim());
    }

    if (gestion_catastro) {
      filtros.gestion_catastro = gestion_catastro;
    }

    const condiciones: FindOptionsWhere<Inmueble>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);
      condiciones.push(
        { ...filtros, direccion: busqueda },
        { ...filtros, numero_inmueble: busqueda },
        { ...filtros, localidad: busqueda },
        { ...filtros, codigo_catastral: busqueda },
        { ...filtros, folio_real: busqueda },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.inmuebleRepository.findAndCount({
        where: condiciones,
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
          municipio: { provincia: true },
        },
        order: { [campoOrdenamiento]: sortOrder ?? 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      });

      const totalPages = Math.ceil(total / limit);

      return {
        items: entidades.map((e) => mapearRespuesta(e)),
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
        `Error al listar inmuebles. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<InmuebleResponse> {
    const entidad = await this.inmuebleRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        municipio: { provincia: true },
      },
    });

    if (!entidad) {
      throw new NotFoundException('No se encontró el inmueble solicitado.');
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateInmuebleDto,
    idUsuario: string,
  ): Promise<InmuebleMessageResponse> {
    const entidad = await this.inmuebleRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró el inmueble solicitado.');
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un inmueble inactivo.',
      );
    }

    if (dto.numero_inmueble && dto.numero_inmueble.trim().toUpperCase() !== entidad.numero_inmueble) {
      const existente = await this.inmuebleRepository.findOne({
        where: { numero_inmueble: ILike(dto.numero_inmueble.trim()) },
      });
      if (existente && existente.id !== id) {
        throw new ConflictException('Ya existe un inmueble con ese número.');
      }
      dto.numero_inmueble = dto.numero_inmueble.trim().toUpperCase();
    }

    if (dto.municipio_id) await this.validarMunicipioActivo(dto.municipio_id);

    Object.assign(entidad, {
      ...dto,
      ...(dto.latitud !== undefined
        ? { latitud: dto.latitud === null ? null : String(dto.latitud) }
        : {}),
      ...(dto.longitud !== undefined
        ? { longitud: dto.longitud === null ? null : String(dto.longitud) }
        : {}),
    });
    if (dto.municipio_id) entidad.municipio = { id: dto.municipio_id } as Municipio;
    else if (dto.municipio_id === null) entidad.municipio = null;
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.inmuebleRepository.save(entidad);
      return {
        message: 'Inmueble actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe un inmueble con ese número.');
      }
      this.logger.error(
        `Error al actualizar inmueble. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<InmuebleMessageResponse> {
    const entidad = await this.inmuebleRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró el inmueble solicitado.');
    }

    const nuevoEstado = entidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    entidad.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      entidad.deletedAt = new Date();
      entidad._user_delete = idUsuario;
      entidad.usuario_eliminador = { id: idUsuario } as Usuario;
    } else {
      entidad.deletedAt = null;
      entidad._user_delete = null;
      entidad.usuario_eliminador = null;
    }

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.inmuebleRepository.save(entidad);

    return {
      message: `Inmueble ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }

  private async validarMunicipioActivo(id: string): Promise<void> {
    const municipio = await this.municipioRepository.findOne({
      where: { id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!municipio) {
      throw new NotFoundException('El municipio seleccionado no está activo o no existe.');
    }
  }
}
