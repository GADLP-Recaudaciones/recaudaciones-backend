import { randomUUID } from 'crypto';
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
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { Pago } from './entities/pago.entity';
import { CreatePagoDto } from './dto/create-pago.dto';
import { UpdatePagoDto } from './dto/update-pago.dto';
import { QueryPagoDto } from './dto/query-pago.dto';
import { VerificarPagoDto } from './dto/verificar-pago.dto';

import {
  PagoMessageResponse,
  PagoResponse,
} from './interface/pago-response.interface';

import { mapearRespuesta } from './util/map-response-pago.util';

import { UsuarioService } from 'src/modules/seguridad/usuario/usuario.service';
import { CotizacionService } from 'src/modules/tramite-vut/cotizacion/cotizacion.service';
import { CuentaBancariaService } from 'src/modules/catalogo/cuenta-bancaria/cuenta-bancaria.service';

import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

@Injectable()
export class PagoService {
  private readonly logger = new Logger(PagoService.name);

  constructor(
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,
    private readonly usuarioService: UsuarioService,
    private readonly cotizacionService: CotizacionService,
    private readonly cuentaBancariaService: CuentaBancariaService,
  ) {}

  /**
   * Registra un nuevo pago.
   */
  async crear(
    dto: CreatePagoDto,
    idUsuario: string,
  ): Promise<PagoMessageResponse> {
    await this.usuarioService.validarUsuario(idUsuario);

    if (dto.cotizacion_id) {
      await this.cotizacionService.buscarPorId(dto.cotizacion_id);
    }

    if (dto.cuenta_destino_id) {
      await this.cuentaBancariaService.validarCuentaBancaria(
        dto.cuenta_destino_id,
      );
    }

    const pago = this.pagoRepository.create({
      id: randomUUID(),
      cotizacion_id: dto.cotizacion_id ?? null,
      tipo: dto.tipo,
      monto: dto.monto.toFixed(2),
      fecha_pago: new Date(dto.fecha_pago),
      cuenta_destino_id: dto.cuenta_destino_id ?? null,
      nro_comprobante: dto.nro_comprobante ?? null,
      nro_transaccion: dto.nro_transaccion ?? null,
      estado_pago: 'PENDIENTE',
      verificado_por_id: null,
      fecha_verificacion: null,
      referencia_sigep: dto.referencia_sigep ?? null,
      observaciones: dto.observaciones ?? null,
      estado: 'ACTIVO',
      createdAt: new Date(),
      updatedAt: null,
      deletedAt: null,
      usuario_creador: { id: idUsuario },
    });

    try {
      await this.pagoRepository.save(pago);

      return {
        message: 'Pago registrado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('El pago ya se encuentra registrado');
      }

      this.logger.error(
        `Error al crear un pago. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo registrar el pago');
    }
  }

  /**
   * Lista los pagos aplicando filtros, búsqueda y paginación.
   */
  async listar(query: QueryPagoDto): Promise<PaginatedResponse<PagoResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status,
      search,
      estado_pago,
      tipo,
      cotizacion_id,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'createdAt',
      fecha_pago: 'fecha_pago',
      monto: 'monto',
      tipo: 'tipo',
      estado_pago: 'estado_pago',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    const where: FindOptionsWhere<Pago> = {};

    if (status && status !== 'TODOS') {
      where.estado = status;
    } else if (!status) {
      where.estado = 'ACTIVO';
    }

    if (estado_pago) {
      where.estado_pago = estado_pago;
    }

    if (tipo) {
      where.tipo = tipo;
    }

    if (cotizacion_id) {
      where.cotizacion_id = cotizacion_id;
    }

    if (startDate && endDate) {
      where.fecha_pago = Between(
        new Date(`${startDate}T00:00:00`),
        new Date(`${endDate}T23:59:59.999`),
      );
    } else if (startDate) {
      where.fecha_pago = MoreThanOrEqual(new Date(`${startDate}T00:00:00`));
    } else if (endDate) {
      where.fecha_pago = LessThanOrEqual(new Date(`${endDate}T23:59:59.999`));
    }

    const condiciones: FindOptionsWhere<Pago>[] = search
      ? [
          { ...where, tipo: ILike(`%${search}%`) },
          { ...where, nro_comprobante: ILike(`%${search}%`) },
          { ...where, nro_transaccion: ILike(`%${search}%`) },
          { ...where, referencia_sigep: ILike(`%${search}%`) },
        ]
      : [where];

    try {
      const [registros, total] = await this.pagoRepository.findAndCount({
        where: condiciones,
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
          verificado_por: true,
        },
        order: {
          [campoOrdenamiento]: sortOrder,
        },
        skip: (page - 1) * limit,
        take: limit,
      });

      const items: PagoResponse[] = registros.map((pago) =>
        mapearRespuesta(pago),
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
      this.logger.error(
        `Error al listar pagos. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Busca un pago mediante su identificador.
   */
  async buscarPorId(id: string): Promise<PagoResponse> {
    const pago = await this.pagoRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        verificado_por: true,
      },
    });

    if (!pago) {
      throw new NotFoundException('No existe un pago con ese identificador');
    }

    this.logger.log(`Pago encontrado. ID: ${id}`);

    return mapearRespuesta(pago);
  }

  /**
   * Busca los pagos asociados a una cotización.
   */
  async buscarPorCotizacion(cotizacionId: string): Promise<PagoResponse[]> {
    await this.cotizacionService.buscarPorId(cotizacionId);

    const pagos = await this.pagoRepository.find({
      where: {
        cotizacion_id: cotizacionId,
        estado: 'ACTIVO',
      },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        verificado_por: true,
      },
      order: {
        fecha_pago: 'DESC',
      },
    });

    return pagos.map((pago) => mapearRespuesta(pago));
  }

  /**
   * Actualiza la información de un pago pendiente.
   */
  async actualizar(
    id: string,
    dto: UpdatePagoDto,
    idUsuario: string,
  ): Promise<PagoMessageResponse> {
    const pago = await this.pagoRepository.findOne({
      where: { id },
    });

    if (!pago) {
      throw new NotFoundException('No existe un pago con ese identificador');
    }

    if (pago.estado !== 'ACTIVO') {
      throw new ConflictException('No se puede actualizar un pago inactivo');
    }

    if (pago.estado_pago !== 'PENDIENTE') {
      throw new ConflictException('Solo se pueden actualizar pagos pendientes');
    }

    await this.usuarioService.validarUsuario(idUsuario);

    if (dto.cotizacion_id) {
      await this.cotizacionService.buscarPorId(dto.cotizacion_id);
    }

    if (dto.cuenta_destino_id) {
      await this.cuentaBancariaService.validarCuentaBancaria(
        dto.cuenta_destino_id,
      );
    }

    if (dto.tipo !== undefined) pago.tipo = dto.tipo;
    if (dto.monto !== undefined) pago.monto = dto.monto.toFixed(2);

    if (dto.fecha_pago !== undefined) {
      pago.fecha_pago = new Date(dto.fecha_pago);
    }

    if (dto.cotizacion_id !== undefined) {
      pago.cotizacion_id = dto.cotizacion_id;
    }

    if (dto.cuenta_destino_id !== undefined) {
      pago.cuenta_destino_id = dto.cuenta_destino_id;
    }

    if (dto.nro_comprobante !== undefined) {
      pago.nro_comprobante = dto.nro_comprobante;
    }

    if (dto.nro_transaccion !== undefined) {
      pago.nro_transaccion = dto.nro_transaccion;
    }

    if (dto.referencia_sigep !== undefined) {
      pago.referencia_sigep = dto.referencia_sigep;
    }

    if (dto.observaciones !== undefined) {
      pago.observaciones = dto.observaciones;
    }

    pago.updatedAt = new Date();
    pago.usuario_actualizador_id = idUsuario;

    try {
      await this.pagoRepository.save(pago);

      return {
        message: 'Pago actualizado correctamente',
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al actualizar el pago. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo actualizar el pago');
    }
  }

  /**
   * Confirma o rechaza un pago pendiente.
   */
  async verificar(
    id: string,
    dto: VerificarPagoDto,
    idUsuario: string,
  ): Promise<PagoMessageResponse> {
    const pago = await this.pagoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
      },
    });

    if (!pago) {
      throw new NotFoundException(
        'No existe un pago activo con ese identificador',
      );
    }

    if (pago.estado_pago !== 'PENDIENTE') {
      throw new ConflictException('El pago ya fue verificado anteriormente');
    }

    await this.usuarioService.validarUsuario(idUsuario);

    pago.estado_pago = dto.estado_pago;
    pago.verificado_por_id = idUsuario;
    pago.fecha_verificacion = new Date();
    pago.observaciones = dto.observaciones ?? pago.observaciones;
    pago.updatedAt = new Date();
    pago.usuario_actualizador_id = idUsuario;

    try {
      await this.pagoRepository.save(pago);

      return {
        message:
          dto.estado_pago === 'CONFIRMADO'
            ? 'Pago confirmado correctamente'
            : 'Pago rechazado correctamente',
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al verificar el pago. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo verificar el pago');
    }
  }

  /**
   * Alterna el estado lógico del pago.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<PagoMessageResponse> {
    const pago = await this.pagoRepository.findOne({
      where: { id },
    });

    if (!pago) {
      throw new NotFoundException('No existe un pago con ese identificador');
    }

    await this.usuarioService.validarUsuario(idUsuario);

    const nuevoEstado = pago.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    pago.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      pago.deletedAt = new Date();
      pago.usuario_eliminador_id = idUsuario;
      pago.updatedAt = null;
      pago.usuario_actualizador_id = null;
    } else {
      pago.deletedAt = null;
      pago.usuario_eliminador_id = null;
      pago.updatedAt = new Date();
      pago.usuario_actualizador_id = idUsuario;
    }

    try {
      await this.pagoRepository.save(pago);

      return {
        message: `Pago ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del pago. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del pago',
      );
    }
  }
}
