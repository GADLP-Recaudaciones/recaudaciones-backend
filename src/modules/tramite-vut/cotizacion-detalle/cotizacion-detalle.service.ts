import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

import { CotizacionDetalle } from './entities/cotizacion-detalle.entity';
import { DetalleCotizacionPreparado } from './interface/cotizacion-response-interface';
import { Cotizacion } from '../cotizacion/entities/cotizacion.entity';

@Injectable()
export class CotizacionDetalleService {
  private readonly logger = new Logger(CotizacionDetalleService.name);

  constructor(
    @InjectRepository(CotizacionDetalle)
    private readonly cotizacionDetalleRepository: Repository<CotizacionDetalle>,
  ) {}

  /**
   * Crear los detalles de una cotización.
   * Se ejecuta dentro de la transacción de CotizacionService.
   */
  async crearDetalles(
    manager: EntityManager,
    cotizacionId: string,
    detalles: DetalleCotizacionPreparado[],
    idUsuario: string,
  ): Promise<CotizacionDetalle[]> {
    const repository = manager.getRepository(CotizacionDetalle);
    const ahora = new Date();

    const entidades = detalles.map((detalle) =>
      repository.create({
        cotizacion: { id: cotizacionId } as Cotizacion,
        arancel_det_id: detalle.arancel_det_id,
        tarifa_id: detalle.tarifa_id,
        tarifa: {
          id: detalle.tarifa_id,
          arancel_det_id: detalle.arancel_det_id,
        },
        descripcion_aplicada: detalle.descripcion_aplicada,
        cantidad: detalle.cantidad,
        precio_unitario: detalle.precio_unitario,
        subtotal: detalle.subtotal,
        estado: 'ACTIVO',
        createdAt: ahora,
        updatedAt: ahora,
        _user_created: idUsuario,
        usuarioCreador: { id: idUsuario },
      }),
    );

    return repository.save(entidades);
  }

  /**
   * Listar los detalles pertenecientes a una cotización.
   */
  async listarPorCotizacion(
    cotizacionId: string,
  ): Promise<CotizacionDetalle[]> {
    try {
      const detalles = await this.cotizacionDetalleRepository.find({
        where: {
          cotizacion_id: cotizacionId,
        },
        relations: {
          arancel_det: true,
          tarifa: true,
        },
        order: {
          createdAt: 'ASC',
        },
      });

      return detalles;
    } catch (error) {
      this.logger.error(
        `Error al listar detalles de cotización ${cotizacionId}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener los detalles de la cotización.',
      );
    }
  }

  /**
   * Buscar un detalle específico por su identificador.
   */
  async buscarPorId(id: string): Promise<CotizacionDetalle> {
    try {
      const detalle = await this.cotizacionDetalleRepository.findOne({
        where: { id },
        relations: {
          cotizacion: true,
          arancel_det: true,
          tarifa: true,
          usuarioCreador: true,
        },
      });

      if (!detalle) {
        throw new NotFoundException(
          'No se encontró el detalle de cotización solicitado.',
        );
      }

      return detalle;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al buscar detalle de cotización ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo obtener el detalle de cotización.',
      );
    }
  }

  /**
   * Cambiar el estado de un detalle.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<{ message: string }> {
    try {
      const detalle = await this.cotizacionDetalleRepository.findOne({
        where: { id },
      });

      if (!detalle) {
        throw new NotFoundException(
          'No se encontró el detalle de cotización solicitado.',
        );
      }

      const ahora = new Date();

      if (detalle.estado === 'ACTIVO') {
        detalle.estado = 'INACTIVO';
        detalle.deletedAt = ahora;
        detalle._user_delete = idUsuario;
        detalle._user_update = null;
      } else {
        detalle.estado = 'ACTIVO';
        detalle.deletedAt = null;
        detalle._user_delete = null;
        detalle._user_update = idUsuario;
      }

      detalle.updatedAt = ahora;

      await this.cotizacionDetalleRepository.save(detalle);

      return {
        message: `El detalle de cotización fue ${
          detalle.estado === 'ACTIVO' ? 'activado' : 'inactivado'
        } correctamente.`,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al cambiar estado del detalle de cotización ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del detalle de cotización.',
      );
    }
  }
}
