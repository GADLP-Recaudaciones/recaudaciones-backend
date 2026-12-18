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
  Brackets,
  FindOptionsWhere,
  ILike,
  IsNull,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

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
        _deleted_at: IsNull(),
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
      arancel_detalle_id: dto.arancel_detalle_id,
      vigente_desde: dto.vigente_desde,
      vigente_hasta: dto.vigente_hasta ?? null,
      monto: String(dto.monto),
      tipo: dto.tipo ?? 'FIJO',
      descripcion: dto.descripcion ?? null,
      tipo_moneda: dto.tipo_moneda ?? 'Bs',
      estado: 'ACTIVO',

      arancel_detalle: { id: dto.arancel_detalle_id } as ArancelDetalle,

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
      sortBy = '_created_at',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status,
      search,
      arancel_detalle_id,
    } = query;

    // Validar rango de fechas
    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    // Campos permitidos para ordenar
    const camposOrdenamiento: Record<string, string> = {
      _created_at: '_created_at',
      createdAt: '_created_at',
      vigente_desde: 'vigente_desde',
      vigente_hasta: 'vigente_hasta',
      monto: 'monto',
      tipo: 'tipo',
      tipo_moneda: 'tipo_moneda',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    // Validar dirección del ordenamiento
    if (!['ASC', 'DESC'].includes(sortOrder)) {
      throw new BadRequestException(
        'La dirección del ordenamiento no es válida.',
      );
    }

    // Construir condiciones
    const where: FindOptionsWhere<ArancelTarifa>[] = [];

    const condiciones: FindOptionsWhere<ArancelTarifa> = {};

    // Filtro por estado
    if (status && status !== 'TODOS') {
      condiciones.estado = status;
    } else if (!status) {
      condiciones.estado = 'ACTIVO';
    }

    if (arancel_detalle_id) {
      condiciones.arancel_detalle_id = arancel_detalle_id;
    }

    // Filtro por fechas
    if (startDate && endDate) {
      condiciones._created_at = Between(
        new Date(`${startDate}T00:00:00.000Z`),
        new Date(`${endDate}T23:59:59.999Z`),
      );
    } else if (startDate) {
      condiciones._created_at = MoreThanOrEqual(
        new Date(`${startDate}T00:00:00.000Z`),
      );
    } else if (endDate) {
      condiciones._created_at = LessThanOrEqual(
        new Date(`${endDate}T23:59:59.999Z`),
      );
    }

    // Búsqueda general
    if (search) {
      where.push(
        {
          ...condiciones,
          arancel_detalle: { nro_arancel: ILike(`%${search}%`) },
        },
        {
          ...condiciones,
          arancel_detalle: { descripcion: ILike(`%${search}%`) },
        },
        {
          ...condiciones,
          arancel_detalle: {
            arancel_general: { nombre: ILike(`%${search}%`) },
          },
        },
        {
          ...condiciones,
          descripcion: ILike(`%${search}%`),
        },
        {
          ...condiciones,
          tipo: ILike(`%${search}%`),
        },
      );
    } else {
      where.push(condiciones);
    }

    const skip = (page - 1) * limit;

    try {
      const [registros, total] = await this.tarifaRepository.findAndCount({
        where,
        relations: {
          arancel_detalle: {
            arancel_general: true,
          },
          _user_created_relacion: true,
          _user_update_relacion: true,
        },
        order: {
          [campoOrdenamiento]: sortOrder,
        },
        skip,
        take: limit,
      });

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

      throw new InternalServerErrorException(
        'No se pudieron listar las tarifas.',
      );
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
        where: {
          id: dto.arancel_detalle_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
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
    // Aplicar campos editables uno por uno
    if (dto.arancel_detalle_id !== undefined) {
      tarifa.arancel_detalle_id = dto.arancel_detalle_id;
      tarifa.arancel_detalle = {
        id: dto.arancel_detalle_id,
      } as ArancelDetalle;
    }

    if (dto.vigente_desde !== undefined) {
      tarifa.vigente_desde = dto.vigente_desde;
    }

    if (dto.vigente_hasta !== undefined) {
      tarifa.vigente_hasta = dto.vigente_hasta;
    }

    if (dto.monto !== undefined) {
      tarifa.monto = String(dto.monto);
    }

    if (dto.tipo !== undefined) {
      tarifa.tipo = dto.tipo;
    }

    if (dto.descripcion !== undefined) {
      tarifa.descripcion = dto.descripcion;
    }

    if (dto.tipo_moneda !== undefined) {
      tarifa.tipo_moneda = dto.tipo_moneda;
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

    if (!tarifa) {
      throw new NotFoundException(
        'No existe una tarifa con ese identificador.',
      );
    }

    const nuevoEstado = tarifa.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    // Verificar solapamiento cuando se vuelve a activar.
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
      tarifa._user_delete_relacion = {
        id: idUsuario,
      } as Usuario;

      tarifa._deleted_at = new Date();
    } else {
      tarifa._user_delete = null;
      tarifa._user_delete_relacion = null;
      tarifa._deleted_at = null;

      tarifa._user_update = idUsuario;
      tarifa._user_update_relacion = {
        id: idUsuario,
      } as Usuario;

      tarifa._updated_at = new Date();
    }

    try {
      await this.tarifaRepository.save(tarifa);

      return {
        message: `Tarifa ${
          nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
        } correctamente.`,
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
