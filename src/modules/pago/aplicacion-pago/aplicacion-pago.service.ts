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
  DataSource,
  FindOptionsWhere,
  IsNull,
  Repository,
} from 'typeorm';

import { AplicacionPago } from './entities/aplicacion-pago.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';

import { CreateAplicacionPagoDto } from './dto/create-aplicacion-pago.dto';

import {
  AplicacionPagoMessageResponse,
  AplicacionPagoResponse,
} from './interface/aplicacion-pago-response.interface';

import { mapearRespuesta } from './util/map-response-aplicacion-pago.util';

import { UsuarioService } from 'src/modules/seguridad/usuario/usuario.service';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { QueryAplicacionPagoDto } from './dto/query-aplicacion-pago.dto.ts';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';
import { CalculoTributarioService } from 'src/modules/tributaria/calculo-tributario/calculo-tributario.service';
@Injectable()
export class AplicacionPagoService {
  private readonly logger = new Logger(AplicacionPagoService.name);

  constructor(
    @InjectRepository(AplicacionPago)
    private readonly aplicacionPagoRepository: Repository<AplicacionPago>,

    @InjectRepository(CalculoTributario)
    private readonly calculoRepository: Repository<CalculoTributario>,

    private readonly calculoService: CalculoTributarioService,
    private readonly dataSource: DataSource,
    private readonly usuarioService: UsuarioService,
  ) {}

  /**
   * Registra una aplicación de pago.
   */

  async crear(
    dto: CreateAplicacionPagoDto,
    idUsuario: string,
  ): Promise<AplicacionPagoMessageResponse> {
    await this.usuarioService.validarUsuario(idUsuario);

    const tieneLiquidacion = !!dto.liquidacion_id;
    const tieneCalculo = !!dto.calculo_id;

    if (tieneLiquidacion === tieneCalculo) {
      throw new BadRequestException(
        'Debe especificar una sola liquidación o un solo cálculo tributario.',
      );
    }

    if (!Number.isFinite(dto.monto) || dto.monto <= 0) {
      throw new BadRequestException(
        'El monto de aplicación debe ser mayor a cero.',
      );
    }

    try {
      await this.dataSource.transaction('SERIALIZABLE', async (manager) => {
        const pagoRepository = manager.getRepository(Pago);
        const aplicacionRepository = manager.getRepository(AplicacionPago);
        const liquidacionRepository = manager.getRepository(Liquidacion);
        const calculoRepository = manager.getRepository(CalculoTributario);

        // Buscar y bloquear el pago.
        const pago = await pagoRepository.findOne({
          where: {
            id: dto.pago_id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!pago) {
          throw new NotFoundException(
            'No existe un pago activo con ese identificador.',
          );
        }

        if (pago.estado_pago !== 'CONFIRMADO') {
          throw new ConflictException(
            'Solo se pueden aplicar pagos confirmados.',
          );
        }

        // Obtener aplicaciones activas del pago.
        const aplicacionesPago = await aplicacionRepository.find({
          where: {
            pago_id: pago.id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
          select: {
            monto: true,
          },
        });

        // Calcular total aplicado.
        const totalAplicado = aplicacionesPago.reduce(
          (total, aplicacion) => total + Number(aplicacion.monto),
          0,
        );

        const montoPago = Number(pago.monto);
        const montoNuevo = Number(dto.monto.toFixed(2));

        if (totalAplicado + montoNuevo > montoPago + 0.001) {
          throw new ConflictException(
            'El monto de aplicación supera el saldo disponible del pago.',
          );
        }

        // Validar destino: liquidación.
        if (dto.liquidacion_id) {
          const liquidacion = await liquidacionRepository.findOne({
            where: {
              id: dto.liquidacion_id,
              estado: 'ACTIVO',
              deletedAt: IsNull(),
            },
            lock: {
              mode: 'pessimistic_write',
            },
          });

          if (!liquidacion) {
            throw new NotFoundException(
              'No existe una liquidación activa con ese identificador.',
            );
          }

          if (liquidacion.anulado) {
            throw new ConflictException(
              'No se puede aplicar un pago a una liquidación anulada.',
            );
          }

          // Obtener aplicaciones activas de la liquidación.
          const aplicacionesLiquidacion = await aplicacionRepository.find({
            where: {
              liquidacion_id: liquidacion.id,
              estado: 'ACTIVO',
              deletedAt: IsNull(),
            },
            select: {
              monto: true,
            },
          });

          // Calcular total aplicado a la liquidación.
          const totalAplicadoLiquidacion = aplicacionesLiquidacion.reduce(
            (total, aplicacion) => total + Number(aplicacion.monto),
            0,
          );

          const saldoLiquidacion =
            Number(liquidacion.monto_total) - totalAplicadoLiquidacion;

          if (montoNuevo > saldoLiquidacion + 0.001) {
            throw new ConflictException(
              'El monto supera el saldo pendiente de la liquidación.',
            );
          }
        }

        // Validar cálculo tributario.
        if (dto.calculo_id) {
          const calculo = await calculoRepository.findOne({
            where: {
              id: dto.calculo_id,
              estado: 'ACTIVO',
              deletedAt: IsNull(),
            },
            lock: {
              mode: 'pessimistic_write',
            },
          });

          if (!calculo) {
            throw new NotFoundException(
              'No existe un cálculo tributario activo con ese identificador.',
            );
          }
        }

        // Registrar aplicación de pago.
        const ahora = new Date();

        const aplicacion = aplicacionRepository.create({
          id: randomUUID(),
          pago_id: pago.id,
          liquidacion_id: dto.liquidacion_id ?? null,
          calculo_id: dto.calculo_id ?? null,
          monto: montoNuevo.toFixed(2),
          fecha: ahora,
          estado: 'ACTIVO',
          createdAt: ahora,
          updatedAt: null,
          deletedAt: null,
          usuario_creador_id: idUsuario,
          usuario_actualizador_id: null,
          usuario_eliminador_id: null,
          pago: { id: pago.id },
          liquidacion: dto.liquidacion_id ? { id: dto.liquidacion_id } : null,
          calculo: dto.calculo_id ? { id: dto.calculo_id } : null,
          usuario_creador: { id: idUsuario },
        });

        await aplicacionRepository.save(aplicacion);
      });

      return {
        message: 'Aplicación de pago registrada correctamente.',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'La aplicación de pago ya se encuentra registrada.',
        );
      }

      this.logger.error(
        `Error al registrar aplicación de pago. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la aplicación de pago.',
      );
    }
  }

  /**
   * Lista las aplicaciones de pago con filtros y paginación.
   */
  async listar(
    query: QueryAplicacionPagoDto,
  ): Promise<PaginatedResponse<AplicacionPagoResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      startDate,
      endDate,
      status,
      pago_id,
      liquidacion_id,
      calculo_id,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'createdAt',
      fecha: 'fecha',
      monto: 'monto',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    const where: FindOptionsWhere<AplicacionPago> = {};

    if (status && status !== 'TODOS') {
      where.estado = status;
    } else if (!status) {
      where.estado = 'ACTIVO';
    }

    if (pago_id) where.pago_id = pago_id;
    if (liquidacion_id) where.liquidacion_id = liquidacion_id;
    if (calculo_id) where.calculo_id = calculo_id;

    if (startDate && endDate) {
      where.fecha = Between(
        new Date(`${startDate}T00:00:00`),
        new Date(`${endDate}T23:59:59.999`),
      );
    } else if (startDate) {
      where.fecha = Between(
        new Date(`${startDate}T00:00:00`),
        new Date('2999-12-31T23:59:59.999'),
      );
    } else if (endDate) {
      where.fecha = Between(
        new Date('1900-01-01T00:00:00'),
        new Date(`${endDate}T23:59:59.999`),
      );
    }

    try {
      const [registros, total] =
        await this.aplicacionPagoRepository.findAndCount({
          where,
          relations: {
            usuario_creador: true,
            usuario_actualizador: true,
          },
          order: {
            [campoOrdenamiento]: sortOrder,
          },
          skip: (page - 1) * limit,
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
    } catch (error: unknown) {
      this.logger.error(
        `Error al listar aplicaciones de pago. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron listar las aplicaciones de pago.',
      );
    }
  }

  /**
   * Busca una aplicación de pago por ID.
   */
  async buscarPorId(id: string): Promise<AplicacionPagoResponse> {
    const aplicacion = await this.aplicacionPagoRepository.findOne({
      where: { id },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!aplicacion) {
      throw new NotFoundException(
        'No existe una aplicación de pago con ese identificador.',
      );
    }

    return mapearRespuesta(aplicacion);
  }

  /**
   * Cambia el estado lógico de una aplicación de pago.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<AplicacionPagoMessageResponse> {
    const aplicacion = await this.aplicacionPagoRepository.findOne({
      where: { id },
    });

    if (!aplicacion) {
      throw new NotFoundException(
        'No existe una aplicación de pago con ese identificador.',
      );
    }

    await this.usuarioService.validarUsuario(idUsuario);

    const nuevoEstado = aplicacion.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    if (nuevoEstado === 'ACTIVO') {
      throw new ConflictException(
        'Para reactivar una aplicación debe verificarse nuevamente la disponibilidad del pago y su destino.',
      );
    }

    aplicacion.estado = nuevoEstado;
    aplicacion.deletedAt = new Date();
    aplicacion.updatedAt = new Date();
    aplicacion.usuario_eliminador_id = idUsuario;
    aplicacion.usuario_actualizador_id = idUsuario;

    try {
      await this.aplicacionPagoRepository.save(aplicacion);

      return {
        message: 'Aplicación de pago inactivada correctamente.',
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de aplicación de pago. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado de la aplicación de pago.',
      );
    }
  }
}
