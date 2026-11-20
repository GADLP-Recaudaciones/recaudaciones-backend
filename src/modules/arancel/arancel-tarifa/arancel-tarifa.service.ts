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

import { ArancelTarifa } from './entities/arancel-tarifa.entity';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';

import { CreateArancelTarifaDto } from './dto/create-arancel-tarifa.dto';
import { UpdateArancelTarifaDto } from './dto/update-arancel-tarifa.dto';
import { QueryArancelTarifaDto } from './dto/query-arancel-tarifa.dto';

import {
  ArancelTarifaResponse,
  ArancelTarifaMessageResponse,
} from './interface/arancel-tarifa-response.interface';

import { mapearRespuesta } from './util/map-response-arancel-tarifa.util';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';

@Injectable()
export class ArancelTarifaService {
  private readonly logger = new Logger(ArancelTarifaService.name);

  constructor(
    @InjectRepository(ArancelTarifa)
    private readonly tarifaRepository: Repository<ArancelTarifa>,

    @InjectRepository(ArancelDetalle)
    private readonly detalleRepository: Repository<ArancelDetalle>,
  ) {}

  /** Obtiene la única tarifa activa que cubre la fecha solicitada. */
  async obtenerTarifaVigente(
    arancelDetalleId: string,
    fecha: string,
  ): Promise<ArancelTarifa> {
    const tarifas = await this.tarifaRepository
      .createQueryBuilder('tarifa')
      .where('tarifa.arancel_detalle_id = :arancelDetalleId', {
        arancelDetalleId,
      })
      .andWhere('tarifa.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('tarifa._deleted_at IS NULL')
      .andWhere('tarifa.vigente_desde <= :fecha', { fecha })
      .andWhere(
        '(tarifa.vigente_hasta IS NULL OR tarifa.vigente_hasta >= :fecha)',
        { fecha },
      )
      .getMany();

    if (tarifas.length === 0) {
      throw new NotFoundException(
        'No existe una tarifa vigente para el arancel seleccionado.',
      );
    }

    if (tarifas.length > 1) {
      throw new ConflictException(
        'Existe más de una tarifa vigente para el mismo arancel.',
      );
    }

    return tarifas[0];
  }

  private readonly relaciones = {
    arancel_detalle: {
      arancel_general: true,
      unidad_ejecutora: true,
    },
    _user_created_relacion: true,
    _user_update_relacion: true,
  };

  private validarPeriodo(
    desde: string,
    hasta: string | null | undefined,
  ): void {
    if (hasta && desde > hasta) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }
  }

  /**
   * Comprueba si existe una tarifa cuyo período se superponga
   * con el período que se desea registrar o actualizar.
   */
  private async verificarSolapamiento(
    detalleId: string,
    desde: string,
    hasta: string | null | undefined,
    excluirId?: string,
  ): Promise<void> {
    const query = this.tarifaRepository
      .createQueryBuilder('tarifa')
      .where('tarifa.arancel_detalle_id = :detalleId', { detalleId })
      .andWhere('tarifa.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('tarifa._deleted_at IS NULL')
      .andWhere("tarifa.vigente_desde <= COALESCE(:hasta, DATE '9999-12-31')", {
        hasta: hasta ?? null,
      })
      .andWhere(
        new Brackets((qb) => {
          qb.where('tarifa.vigente_hasta IS NULL').orWhere(
            'tarifa.vigente_hasta >= :desde',
            { desde },
          );
        }),
      );

    if (excluirId) {
      query.andWhere('tarifa.id != :excluirId', { excluirId });
    }

    const existente = await query.getOne();

    if (existente) {
      throw new ConflictException(
        'El período de vigencia se superpone con otra tarifa activa del mismo detalle.',
      );
    }
  }

  async crear(
    dto: CreateArancelTarifaDto,
    idUsuario: string,
  ): Promise<ArancelTarifaMessageResponse> {
    this.validarPeriodo(dto.vigente_desde, dto.vigente_hasta);

    const detalle = await this.detalleRepository.findOne({
      where: {
        id: dto.arancel_detalle_id,
        estado: 'ACTIVO',
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de arancel activo con ese identificador.',
      );
    }

    await this.verificarSolapamiento(
      dto.arancel_detalle_id,
      dto.vigente_desde,
      dto.vigente_hasta,
    );

    const tarifa = this.tarifaRepository.create({
      ...dto,
      monto: String(dto.monto),
      vigente_hasta: dto.vigente_hasta ?? null,
      estado: 'ACTIVO',
      arancel_detalle: { id: dto.arancel_detalle_id } as ArancelDetalle,
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_created_relacion: { id: idUsuario } as Usuario,
      _user_update: null,
      _user_delete: null,
    });

    try {
      await this.tarifaRepository.save(tarifa);

      return {
        message: 'Tarifa de arancel registrada correctamente.',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un registro de tarifa con los datos proporcionados.',
        );
      }

      this.logger.error(
        `Error al crear tarifa. Detalle: ${dto.arancel_detalle_id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo registrar la tarifa.');
    }
  }

  async listar(
    query: QueryArancelTarifaDto,
  ): Promise<PaginatedResponse<ArancelTarifaResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status,
      search,
      arancel_detalle_id,
      vigente_desde,
      vigente_hasta,
      monto_min,
      monto_max,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    if (
      monto_min !== undefined &&
      monto_max !== undefined &&
      monto_min > monto_max
    ) {
      throw new BadRequestException(
        'El monto mínimo no puede ser mayor al monto máximo.',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'tarifa._created_at',
      vigente_desde: 'tarifa.vigente_desde',
      vigente_hasta: 'tarifa.vigente_hasta',
      monto: 'tarifa.monto',
      estado: 'tarifa.estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    const qb = this.tarifaRepository
      .createQueryBuilder('tarifa')
      .leftJoinAndSelect('tarifa.arancel_detalle', 'detalle')
      .leftJoinAndSelect('detalle.arancel_general', 'general')
      .leftJoinAndSelect('detalle.unidad_ejecutora', 'unidad')
      .leftJoinAndSelect('tarifa._user_created_relacion', 'creador')
      .leftJoinAndSelect('tarifa._user_update_relacion', 'actualizador')
      .where('tarifa._deleted_at IS NULL');

    if (status && status !== 'TODOS') {
      qb.andWhere('tarifa.estado = :status', { status });
    } else if (!status) {
      qb.andWhere('tarifa.estado = :status', { status: 'ACTIVO' });
    }

    if (arancel_detalle_id) {
      qb.andWhere('tarifa.arancel_detalle_id = :arancel_detalle_id', {
        arancel_detalle_id,
      });
    }

    if (vigente_desde) {
      qb.andWhere('tarifa.vigente_desde >= :vigente_desde', {
        vigente_desde,
      });
    }

    if (vigente_hasta) {
      qb.andWhere(
        '(tarifa.vigente_hasta IS NULL OR tarifa.vigente_hasta <= :vigente_hasta)',
        { vigente_hasta },
      );
    }

    if (startDate) {
      qb.andWhere('tarifa._created_at >= :startDate', { startDate });
    }

    if (endDate) {
      qb.andWhere('tarifa._created_at <= :endDate', {
        endDate: `${endDate} 23:59:59`,
      });
    }

    if (monto_min !== undefined) {
      qb.andWhere('tarifa.monto >= :monto_min', { monto_min });
    }

    if (monto_max !== undefined) {
      qb.andWhere('tarifa.monto <= :monto_max', { monto_max });
    }

    if (search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('detalle.nro_arancel ILIKE :search')
            .orWhere('detalle.descripcion ILIKE :search')
            .orWhere('general.nombre ILIKE :search')
            .orWhere('unidad.nombre ILIKE :search');
        }),
      ).setParameter('search', `%${search}%`);
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await qb
        .orderBy(campoOrdenamiento, sortOrder)
        .skip(skip)
        .take(limit)
        .getManyAndCount();

      const totalPages = Math.ceil(total / limit);

      return {
        items: registros.map(mapearRespuesta),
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
        `Error al listar tarifas. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<ArancelTarifaResponse> {
    const tarifa = await this.tarifaRepository.findOne({
      where: { id },
      relations: this.relaciones,
    });

    if (!tarifa || tarifa._deleted_at) {
      throw new NotFoundException(
        'No existe una tarifa con ese identificador.',
      );
    }

    return mapearRespuesta(tarifa);
  }

  async actualizar(
    id: string,
    dto: UpdateArancelTarifaDto,
    idUsuario: string,
  ): Promise<ArancelTarifaMessageResponse> {
    const tarifa = await this.tarifaRepository.findOne({
      where: { id },
    });

    if (!tarifa || tarifa._deleted_at) {
      throw new NotFoundException(
        'No existe una tarifa con ese identificador.',
      );
    }

    if (tarifa.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede actualizar una tarifa inactiva.',
      );
    }

    const detalleId = dto.arancel_detalle_id ?? tarifa.arancel_detalle_id;
    const desde = dto.vigente_desde ?? tarifa.vigente_desde;
    const hasta =
      dto.vigente_hasta !== undefined
        ? dto.vigente_hasta
        : tarifa.vigente_hasta;

    this.validarPeriodo(desde, hasta);

    if (dto.arancel_detalle_id) {
      const detalle = await this.detalleRepository.findOne({
        where: { id: dto.arancel_detalle_id, estado: 'ACTIVO' },
      });

      if (!detalle) {
        throw new NotFoundException(
          'No existe un detalle de arancel activo con ese identificador.',
        );
      }
    }

    if (
      dto.arancel_detalle_id ||
      dto.vigente_desde ||
      dto.vigente_hasta !== undefined
    ) {
      await this.verificarSolapamiento(detalleId, desde, hasta, id);
    }

    Object.assign(tarifa, dto);

    if (dto.arancel_detalle_id) {
      tarifa.arancel_detalle = {
        id: dto.arancel_detalle_id,
      } as ArancelDetalle;
    }

    tarifa._updated_at = new Date();
    tarifa._user_update = idUsuario;
    tarifa._user_update_relacion = { id: idUsuario } as Usuario;

    try {
      await this.tarifaRepository.save(tarifa);

      return {
        message: 'Tarifa de arancel actualizada correctamente.',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('La tarifa ya existe.');
      }

      this.logger.error(
        `Error al actualizar tarifa. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar la tarifa.',
      );
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelTarifaMessageResponse> {
    const tarifa = await this.tarifaRepository.findOne({
      where: { id },
    });

    if (!tarifa || tarifa._deleted_at) {
      throw new NotFoundException(
        'No existe una tarifa con ese identificador.',
      );
    }

    const nuevoEstado = tarifa.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    if (nuevoEstado === 'ACTIVO') {
      await this.verificarSolapamiento(
        tarifa.arancel_detalle_id,
        tarifa.vigente_desde,
        tarifa.vigente_hasta,
        tarifa.id,
      );
    }

    tarifa.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      tarifa._user_delete = idUsuario;
      tarifa._user_delete_relacion = { id: idUsuario } as Usuario;
      tarifa._deleted_at = new Date();

      tarifa._user_update = null;
      tarifa._user_update_relacion = null;
      tarifa._updated_at = null;
    } else {
      tarifa._user_delete = null;
      tarifa._user_delete_relacion = null;
      tarifa._deleted_at = null;

      tarifa._user_update = idUsuario;
      tarifa._user_update_relacion = { id: idUsuario } as Usuario;
      tarifa._updated_at = new Date();
    }

    try {
      await this.tarifaRepository.save(tarifa);

      return {
        message: `Tarifa ${nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'} correctamente.`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de tarifa. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado de la tarifa.',
      );
    }
  }
}
