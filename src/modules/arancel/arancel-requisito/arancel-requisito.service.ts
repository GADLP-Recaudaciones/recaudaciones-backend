import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, IsNull, Repository } from 'typeorm';

import { ArancelRequisito } from './entities/arancel-requisito.entity';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';
import { Requisito } from 'src/modules/catalogo/requisito/entities/requisito.entity';

import { CreateArancelRequisitoDto } from './dto/create-arancel-requisito.dto';
import { UpdateArancelRequisitoDto } from './dto/update-arancel-requisito.dto';

import {
  ArancelRequisitoResponse,
  ArancelRequisitoMessageResponse,
} from './interface/arancel-requisito-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { QueryArancelRequisitoDto } from './dto/query-arancel-tarifa.dto';
import { mapearRespuesta } from './util/map-response-arancel-tarifa.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CreateArancelRequisitoBulkDto } from './dto/create-arancel-requisito-bulk.dto';

@Injectable()
export class ArancelRequisitoService {
  private readonly logger = new Logger(ArancelRequisitoService.name);

  constructor(
    @InjectRepository(ArancelRequisito)
    private readonly arancelRequisitoRepository: Repository<ArancelRequisito>,

    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,

    @InjectRepository(Requisito)
    private readonly requisitoRepository: Repository<Requisito>,
  ) {}

  // Comprueba que el detalle del arancel exista y esté activo.
  private async validarDetalle(id: string): Promise<void> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de arancel activo con ese identificador',
      );
    }
  }

  // Comprueba que el requisito del catálogo exista y esté activo.
  private async validarRequisito(id: string): Promise<void> {
    const requisito = await this.requisitoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!requisito) {
      throw new NotFoundException(
        'No existe un requisito activo con ese identificador',
      );
    }
  }

  // Impide asociar dos veces el mismo requisito al mismo detalle.
  private async validarDuplicado(
    arancelDetalleId: string,
    requisitoId: string,
    idExcluir?: string,
  ): Promise<void> {
    const query = this.arancelRequisitoRepository
      .createQueryBuilder('ar')
      .where('ar.arancel_detalle_id = :arancelDetalleId', {
        arancelDetalleId,
      })
      .andWhere('ar.requisito_id = :requisitoId', {
        requisitoId,
      });

    if (idExcluir) {
      query.andWhere('ar.id != :idExcluir', { idExcluir });
    }

    const existe = await query.getOne();

    if (existe) {
      throw new ConflictException(
        'Este requisito ya se encuentra asociado al detalle del arancel',
      );
    }
  }

  async crear(
    dto: CreateArancelRequisitoDto,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    await this.validarDetalle(dto.arancel_detalle_id);
    await this.validarRequisito(dto.requisito_id);

    await this.validarDuplicado(dto.arancel_detalle_id, dto.requisito_id);

    const registro = this.arancelRequisitoRepository.create({
      arancel_detalle_id: dto.arancel_detalle_id,
      arancel_detalle: { id: dto.arancel_detalle_id },
      requisito_id: dto.requisito_id,
      requisito: { id: dto.requisito_id },
      obligado: dto.obligado ?? true,
      orden: dto.orden,
      estado: 'ACTIVO',
      createdAt: new Date(),
      updatedAt: null,
      deletedAt: null,
      usuario_creador_id: idUsuario,
      usuario_creador: { id: idUsuario },
      usuario_actualizador_id: null,
      usuario_eliminador_id: null,
    });

    try {
      await this.arancelRequisitoRepository.save(registro);

      return {
        message: 'Requisito asociado al arancel correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Este requisito ya se encuentra asociado al detalle del arancel',
        );
      }

      this.logger.error(
        `Error al crear requisito de arancel. Detalle: ${dto.arancel_detalle_id}, Requisito: ${dto.requisito_id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo asociar el requisito al arancel',
      );
    }
  }

  async crearEnBloque(
    dto: CreateArancelRequisitoBulkDto,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    const { arancel_detalle_id, requisitos } = dto;

    // Validar detalle
    await this.validarDetalle(arancel_detalle_id);

    // Evitar requisitos repetidos dentro del arreglo
    const idsRequisitos = requisitos.map((r) => r.requisito_id);

    if (new Set(idsRequisitos).size !== idsRequisitos.length) {
      throw new ConflictException('La lista contiene requisitos duplicados');
    }

    // Validar requisitos existentes y activos
    const requisitosActivos = await this.requisitoRepository.find({
      where: {
        id: In(idsRequisitos),
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (requisitosActivos.length !== idsRequisitos.length) {
      throw new NotFoundException(
        'Uno o más requisitos no existen o están inactivos',
      );
    }

    // Validar asociaciones existentes
    const existentes = await this.arancelRequisitoRepository.find({
      where: {
        arancel_detalle_id,
        requisito_id: In(idsRequisitos),
      },
    });

    if (existentes.length > 0) {
      throw new ConflictException(
        'Uno o más requisitos ya están asociados a este detalle de arancel',
      );
    }

    const ahora = new Date();

    const registros = requisitos.map((requisito) =>
      this.arancelRequisitoRepository.create({
        arancel_detalle_id,
        arancel_detalle: { id: arancel_detalle_id },
        requisito_id: requisito.requisito_id,
        requisito: { id: requisito.requisito_id },
        orden: requisito.orden,
        estado: 'ACTIVO',
        createdAt: ahora,
        updatedAt: null,
        deletedAt: null,
        usuario_creador_id: idUsuario,
        usuario_creador: { id: idUsuario },
        usuario_actualizador_id: null,
        usuario_eliminador_id: null,
      }),
    );

    try {
      await this.arancelRequisitoRepository.manager.transaction(
        async (manager) => {
          await manager.save(ArancelRequisito, registros);
        },
      );

      return {
        message: `${registros.length} requisito(s) asociado(s) correctamente al arancel`,
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Uno o más requisitos ya están asociados a este detalle de arancel',
        );
      }

      this.logger.error(
        `Error al asociar requisitos en bloque. Detalle: ${arancel_detalle_id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron asociar los requisitos al arancel',
      );
    }
  }

  async listar(
    query: QueryArancelRequisitoDto,
  ): Promise<PaginatedResponse<ArancelRequisitoResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      search,
      startDate,
      endDate,
      status,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'ar.createdAt',
      orden: 'ar.orden',
      estado: 'ar.estado',
      obligado: 'ar.obligado',
      nro_arancel: 'detalle.nro_arancel',
      codigo_requisito: 'requisito.codigo',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const queryBuilder = this.arancelRequisitoRepository
      .createQueryBuilder('ar')
      .leftJoinAndSelect('ar.arancel_detalle', 'detalle')
      .leftJoinAndSelect('ar.requisito', 'requisito')
      .leftJoinAndSelect('ar.usuario_creador', 'creador')
      .leftJoinAndSelect('ar.usuario_actualizador', 'actualizador')
      .where('ar.deletedAt IS NULL');

    if (status && status !== 'TODOS') {
      queryBuilder.andWhere('ar.estado = :status', { status });
    } else if (!status) {
      queryBuilder.andWhere('ar.estado = :estadoActivo', {
        estadoActivo: 'ACTIVO',
      });
    }

    if (startDate) {
      queryBuilder.andWhere('ar.createdAt >= :startDate', {
        startDate: new Date(`${startDate}T00:00:00.000`),
      });
    }

    if (endDate) {
      queryBuilder.andWhere('ar.createdAt <= :endDate', {
        endDate: new Date(`${endDate}T23:59:59.999`),
      });
    }

    if (search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('requisito.codigo ILIKE :search', {
            search: `%${search}%`,
          })
            .orWhere('requisito.descripcion ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('detalle.nro_arancel ILIKE :search', {
              search: `%${search}%`,
            })
            .orWhere('detalle.descripcion ILIKE :search', {
              search: `%${search}%`,
            });
        }),
      );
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
    } catch (error: unknown) {
      this.logger.error(
        `Error al listar requisitos de arancel. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron listar los requisitos de arancel',
      );
    }
  }

  async buscarPorId(id: string): Promise<ArancelRequisitoResponse> {
    const registro = await this.arancelRequisitoRepository.findOne({
      where: { id },
      relations: {
        arancel_detalle: true,
        requisito: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!registro) {
      throw new NotFoundException(
        'No existe un requisito de arancel con ese identificador',
      );
    }

    return mapearRespuesta(registro);
  }

  async listarPorDetalle(
    detalleId: string,
    query: QueryArancelRequisitoDto,
  ): Promise<PaginatedResponse<ArancelRequisitoResponse>> {
    await this.validarDetalle(detalleId);

    const { page = 1, limit = 10, sortOrder = 'ASC', status } = query;

    const queryBuilder = this.arancelRequisitoRepository
      .createQueryBuilder('ar')
      .leftJoinAndSelect('ar.arancel_detalle', 'detalle')
      .leftJoinAndSelect('ar.requisito', 'requisito')
      .leftJoinAndSelect('ar.usuario_creador', 'creador')
      .leftJoinAndSelect('ar.usuario_actualizador', 'actualizador')
      .where('ar.arancel_detalle_id = :detalleId', { detalleId })
      .andWhere('ar.deletedAt IS NULL');

    if (status && status !== 'TODOS') {
      queryBuilder.andWhere('ar.estado = :status', { status });
    } else if (!status) {
      queryBuilder.andWhere('ar.estado = :estadoActivo', {
        estadoActivo: 'ACTIVO',
      });
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await queryBuilder
        .orderBy('ar.orden', sortOrder)
        .addOrderBy('ar.createdAt', 'DESC')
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
    } catch (error: unknown) {
      this.logger.error(
        `Error al listar requisitos del detalle: ${detalleId}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener los requisitos del detalle',
      );
    }
  }

  async actualizar(
    id: string,
    dto: UpdateArancelRequisitoDto,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    const registro = await this.arancelRequisitoRepository.findOne({
      where: { id },
    });

    if (!registro) {
      throw new NotFoundException(
        'No existe un requisito de arancel con ese identificador',
      );
    }

    if (registro.estado !== 'ACTIVO' || registro.deletedAt) {
      throw new ConflictException(
        'No se puede actualizar un requisito de arancel inactivo',
      );
    }

    const detalleId = dto.arancel_detalle_id ?? registro.arancel_detalle_id;

    const requisitoId = dto.requisito_id ?? registro.requisito_id;

    if (dto.arancel_detalle_id) {
      await this.validarDetalle(detalleId);
    }

    if (dto.requisito_id) {
      await this.validarRequisito(requisitoId);
    }

    if (
      detalleId !== registro.arancel_detalle_id ||
      requisitoId !== registro.requisito_id
    ) {
      await this.validarDuplicado(detalleId, requisitoId, id);
    }

    Object.assign(registro, dto);

    if (dto.arancel_detalle_id) {
      registro.arancel_detalle = { id: detalleId } as ArancelDetalle;
    }

    if (dto.requisito_id) {
      registro.requisito = { id: requisitoId } as Requisito;
    }

    registro.usuario_actualizador_id = idUsuario;
    registro.usuario_actualizador = { id: idUsuario } as Usuario;
    registro.updatedAt = new Date();

    try {
      await this.arancelRequisitoRepository.save(registro);

      return {
        message: 'Requisito de arancel actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Este requisito ya se encuentra asociado al detalle del arancel',
        );
      }

      this.logger.error(
        `Error al actualizar requisito de arancel. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el requisito de arancel',
      );
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelRequisitoMessageResponse> {
    const registro = await this.arancelRequisitoRepository.findOne({
      where: { id },
    });

    if (!registro) {
      throw new NotFoundException(
        'No existe un requisito de arancel con ese identificador',
      );
    }

    const nuevoEstado = registro.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    registro.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      registro.usuario_eliminador_id = idUsuario;
      registro.usuario_eliminador = { id: idUsuario } as Usuario;
      registro.deletedAt = new Date();

      registro.usuario_actualizador_id = null;
      registro.usuario_actualizador = null;
      registro.updatedAt = null;
    } else {
      registro.usuario_actualizador_id = idUsuario;
      registro.usuario_actualizador = { id: idUsuario } as Usuario;
      registro.updatedAt = new Date();

      registro.usuario_eliminador_id = null;
      registro.usuario_eliminador = null;
      registro.deletedAt = null;
    }

    try {
      await this.arancelRequisitoRepository.save(registro);

      return {
        message: `Requisito de arancel ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del requisito de arancel. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del requisito de arancel',
      );
    }
  }
}
