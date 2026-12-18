import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, Repository } from 'typeorm';

import { Mueble } from './entities/mueble.entity';
import { CreateMuebleDto } from './dto/create-mueble.dto';
import { UpdateMuebleDto } from './dto/update-mueble.dto';
import { QueryMuebleDto } from './dto/query-mueble.dto';
import {
  MuebleCreateResponse,
  MuebleMessageResponse,
  MuebleResponse,
} from './interface/mueble-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-mueble.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Mueble
 * Archivo: mueble.service.ts
 * Descripción:
 * Lógica de negocio para gestionar muebles.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class MuebleService {
  private readonly logger = new Logger(MuebleService.name);

  constructor(
    @InjectRepository(Mueble)
    private readonly muebleRepository: Repository<Mueble>,
  ) {}

  async crear(
    dto: CreateMuebleDto,
    idUsuario: string,
  ): Promise<MuebleCreateResponse> {
    const existeNumero = await this.muebleRepository.findOne({
      where: { numero_mueble: ILike(dto.numero_mueble.trim()) },
    });
    if (existeNumero) {
      throw new ConflictException('Ya existe un mueble con ese número.');
    }

    if (dto.placa) {
      const existe = await this.muebleRepository.findOne({
        where: { placa: dto.placa },
      });
      if (existe) {
        throw new ConflictException('Ya existe un mueble con esa placa.');
      }
    }

    const entidad = this.muebleRepository.create({
      ...dto,
      numero_mueble: dto.numero_mueble.trim().toUpperCase(),
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.muebleRepository.save(entidad);
      return {
        message: 'Mueble registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe un mueble con ese número o placa.');
      }
      this.logger.error(
        `Error al crear mueble. Placa: ${dto.placa ?? 'N/A'}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryMuebleDto,
  ): Promise<PaginatedResponse<MuebleResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      numero_mueble,
      tipo_bien,
      placa,
      anio,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Mueble> = {
      createdAt: 'createdAt',
      tipo_bien: 'tipo_bien',
      placa: 'placa',
      anio: 'anio',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Mueble> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (tipo_bien) {
      filtros.tipo_bien = tipo_bien;
    }

    if (numero_mueble?.trim()) {
      filtros.numero_mueble = ILike(numero_mueble.trim());
    }

    if (placa) {
      filtros.placa = placa;
    }

    if (anio) {
      filtros.anio = anio;
    }

    const condiciones: FindOptionsWhere<Mueble>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);
      condiciones.push(
        { ...filtros, numero_mueble: busqueda },
        { ...filtros, descripcion: busqueda },
        { ...filtros, marca: busqueda },
        { ...filtros, modelo: busqueda },
        { ...filtros, placa: busqueda },
        { ...filtros, matricula: busqueda },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [entidades, total] = await this.muebleRepository.findAndCount({
        where: condiciones,
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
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
        `Error al listar muebles. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

    /*
  Nombre del método: obtenerSiguienteCodigoOtros
  Descripción: Genera el siguiente correlativo con prefijo OTR- (ej. OTR-000001)
  consultando el último numero_mueble con ese prefijo. No modifica la BD.
  Fecha de creación: 2026-12-17
  */
  async obtenerSiguienteCodigoOtros(): Promise<{ codigo: string }> {
    const prefijo = 'OTR-';
    const ultimo = await this.muebleRepository
      .createQueryBuilder('m')
      .where('m.numero_mueble LIKE :prefijo', { prefijo: `${prefijo}%` })
      .orderBy('m.numero_mueble', 'DESC')
      .getOne();

    let siguiente = 1;
    if (ultimo?.numero_mueble) {
      const partes = ultimo.numero_mueble.split('-');
      const numero = Number(partes[1]);
      if (Number.isFinite(numero)) {
        siguiente = numero + 1;
      }
    }

    return { codigo: `${prefijo}${String(siguiente).padStart(6, '0')}` };
  }

  async buscarPorId(id: string): Promise<MuebleResponse> {
    const entidad = await this.muebleRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el mueble solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateMuebleDto,
    idUsuario: string,
  ): Promise<MuebleMessageResponse> {
    const entidad = await this.muebleRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el mueble solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un mueble inactivo.',
      );
    }

    if (dto.numero_mueble && dto.numero_mueble.trim().toUpperCase() !== entidad.numero_mueble) {
      const existeNumero = await this.muebleRepository.findOne({
        where: { numero_mueble: ILike(dto.numero_mueble.trim()) },
      });
      if (existeNumero && existeNumero.id !== id) {
        throw new ConflictException('Ya existe un mueble con ese número.');
      }
      dto.numero_mueble = dto.numero_mueble.trim().toUpperCase();
    }

    if (dto.placa && dto.placa !== entidad.placa) {
      const existe = await this.muebleRepository.findOne({
        where: { placa: dto.placa },
      });
      if (existe && existe.id !== id) {
        throw new ConflictException('Ya existe un mueble con esa placa.');
      }
    }

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.muebleRepository.save(entidad);
      return {
        message: 'Mueble actualizado correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe un mueble con ese número o placa.');
      }
      this.logger.error(
        `Error al actualizar mueble. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<MuebleMessageResponse> {
    const entidad = await this.muebleRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el mueble solicitado.',
      );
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

    await this.muebleRepository.save(entidad);

    return {
      message: `Mueble ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }
}
