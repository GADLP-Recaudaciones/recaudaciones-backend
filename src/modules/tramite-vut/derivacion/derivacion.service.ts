import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';

import { Derivacion } from './entities/derivacion.entity';
import { CreateDerivacionDto } from './dto/create-derivacion.dto';
import { RecibirDerivacionDto } from './dto/recibir-derivacion.dto';
import { CambiarEstadoDerivacionDto } from './dto/cambiar-estado-derivacion.dto';
import { QueryDerivacionDto } from './dto/query-derivacion.dto';

import {
  DerivacionMessageResponse,
  DerivacionResponse,
} from './interface/derivacion-response.interface';

import { mapearRespuesta } from './util/map-response-derivacion.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { UnidadOrganizacionalService } from 'src/modules/seguridad/unidad-organizacional/unidad-organizacional.service';
import { TramiteService } from 'src/modules/tramite/tramite/tramite.service';

@Injectable()
export class DerivacionService {
  private readonly logger = new Logger(DerivacionService.name);

  constructor(
    @InjectRepository(Derivacion)
    private readonly derivacionRepository: Repository<Derivacion>,
    private readonly unidadOrganizacionalService: UnidadOrganizacionalService,
    private readonly tramiteService: TramiteService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Registra una nueva derivación.
   * La derivación se crea inicialmente en estado PENDIENTE.
   */
  async crear(
    dto: CreateDerivacionDto,
    idUsuario: string,
  ): Promise<DerivacionMessageResponse> {
    // Validar que el trámite exista.
    await this.tramiteService.buscarPorId(dto.tramite_id);

    // Validar que la unidad organizacional destino exista y esté activa.
    await this.unidadOrganizacionalService.validarUnidadOrganizacional(
      dto.unidad_organizacional_destino_id,
    );

    const derivacion = this.derivacionRepository.create({
      tramite_id: dto.tramite_id,
      unidad_organizacional_destino_id: dto.unidad_organizacional_destino_id,
      fecha_derivacion: new Date(),
      estado_derivacion: 'PENDIENTE',
      observacion: dto.observacion ?? null,
      estado: 'ACTIVO',
      usuarios_created_id: idUsuario,
      tramite: { id: dto.tramite_id },
      unidadOrganizacionalDestino: { id: dto.unidad_organizacional_destino_id },
      usuarioCreador: { id: idUsuario },
    });

    try {
      await this.derivacionRepository.save(derivacion);

      return {
        message: 'Derivación registrada correctamente.',
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al registrar derivación. Trámite: ${dto.tramite_id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la derivación.',
      );
    }
  }

  /**
   * Lista las derivaciones con filtros y paginación.
   */
  async listar(
    query: QueryDerivacionDto,
  ): Promise<PaginatedResponse<DerivacionResponse>> {
    const {
      page = 1,
      limit = 10,
      tramite_id,
      unidad_organizacional_destino_id,
      estado_derivacion,
    } = query;

    const where: Record<string, unknown> = {
      estado: 'ACTIVO',
      deletedAt: IsNull(),
    };

    if (tramite_id) where.tramite_id = tramite_id;

    if (unidad_organizacional_destino_id) {
      where.unidad_organizacional_destino_id = unidad_organizacional_destino_id;
    }

    if (estado_derivacion) {
      where.estado_derivacion = estado_derivacion;
    }

    try {
      const [derivaciones, total] =
        await this.derivacionRepository.findAndCount({
          where,
          relations: {
            unidadOrganizacionalDestino: true,
            usuarioCreador: true,
            usuarioActualizador: true,
          },
          order: {
            fecha_derivacion: 'DESC',
          },
          skip: (page - 1) * limit,
          take: limit,
        });

      const totalPages = Math.ceil(total / limit);

      return {
        items: derivaciones.map(mapearRespuesta),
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
        'Error al listar derivaciones.',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /**
   * Busca una derivación por su identificador.
   */
  async buscarPorId(id: string): Promise<DerivacionResponse> {
    const derivacion = await this.derivacionRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        unidadOrganizacionalDestino: true,
        usuarioCreador: true,
        usuarioActualizador: true,
      },
    });

    if (!derivacion) {
      throw new NotFoundException('No se encontró la derivación solicitada.');
    }

    return mapearRespuesta(derivacion);
  }

  /**
   * Obtiene el historial de derivaciones de un trámite.
   */
  async buscarPorTramite(tramiteId: string): Promise<DerivacionResponse[]> {
    const derivaciones = await this.derivacionRepository.find({
      where: {
        tramite_id: tramiteId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        unidadOrganizacionalDestino: true,
        usuarioCreador: true,
        usuarioActualizador: true,
      },
      order: {
        fecha_derivacion: 'DESC',
      },
    });

    return derivaciones.map(mapearRespuesta);
  }

  /**
   * Registra la recepción de una derivación.
   */
  async recibir(
    id: string,
    dto: RecibirDerivacionDto,
    idUsuario: string,
  ): Promise<DerivacionMessageResponse> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Derivacion);

      const derivacion = await repository.findOne({
        where: {
          id,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!derivacion) {
        throw new NotFoundException('No se encontró la derivación solicitada.');
      }

      if (derivacion.estado_derivacion !== 'PENDIENTE') {
        throw new ConflictException(
          'La derivación no se encuentra pendiente de recepción.',
        );
      }

      const fechaRecepcion = new Date();

      if (fechaRecepcion < derivacion.fecha_derivacion) {
        throw new BadRequestException(
          'La fecha de recepción no puede ser anterior a la fecha de derivación.',
        );
      }

      derivacion.recibido_por = dto.recibido_por;
      derivacion.fecha_recepcion = fechaRecepcion;
      derivacion.estado_derivacion = 'RECIBIDO';
      derivacion.observacion = dto.observacion;
      derivacion.usuarios_update_id = idUsuario;
      derivacion.updatedAt = new Date();
      derivacion.usuarioActualizador = {
        id: idUsuario,
      } as Derivacion['usuarioActualizador'];

      await repository.save(derivacion);

      return {
        message: 'Recepción de la derivación registrada correctamente.',
      };
    });
  }

  /**
   * Cambia el estado de atención de una derivación.
   */
  async cambiarEstadoDerivacion(
    id: string,
    dto: CambiarEstadoDerivacionDto,
    idUsuario: string,
  ): Promise<DerivacionMessageResponse> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Derivacion);

      const derivacion = await repository.findOne({
        where: {
          id,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!derivacion) {
        throw new NotFoundException('No se encontró la derivación solicitada.');
      }

      if (!['RECIBIDO', 'EN_PROCESO'].includes(derivacion.estado_derivacion)) {
        throw new BadRequestException(
          'La derivación debe estar recibida o en proceso para cambiar su estado.',
        );
      }

      if (
        dto.estado_derivacion === 'CONCLUIDO' &&
        derivacion.estado_derivacion !== 'EN_PROCESO'
      ) {
        throw new BadRequestException(
          'La derivación debe estar en proceso antes de concluirse.',
        );
      }

      if (dto.estado_derivacion === 'DEVUELTO' && !dto.observacion?.trim()) {
        throw new BadRequestException(
          'Debe especificar el motivo de devolución.',
        );
      }

      derivacion.estado_derivacion = dto.estado_derivacion;

      if (dto.observacion !== undefined) {
        derivacion.observacion = dto.observacion;
      }

      derivacion.usuarios_update_id = idUsuario;
      derivacion.updatedAt = new Date();
      derivacion.usuarioActualizador = {
        id: idUsuario,
      } as Derivacion['usuarioActualizador'];

      await repository.save(derivacion);

      return {
        message: `La derivación cambió al estado ${dto.estado_derivacion} correctamente.`,
      };
    });
  }

  /**
   * Cambia el estado lógico del registro.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<DerivacionMessageResponse> {
    const derivacion = await this.derivacionRepository.findOne({
      where: { id },
    });

    if (!derivacion) {
      throw new NotFoundException(
        'No existe una derivación con esa identificación.',
      );
    }

    const nuevoEstado = derivacion.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    derivacion.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      derivacion.usuarios_delete_id = idUsuario;
      derivacion.deletedAt = new Date();
      derivacion.usuarios_update_id = null;
      derivacion.updatedAt = null;
    } else {
      derivacion.usuarios_update_id = idUsuario;
      derivacion.updatedAt = new Date();
      derivacion.usuarios_delete_id = null;
      derivacion.deletedAt = null;
    }

    try {
      await this.derivacionRepository.save(derivacion);

      return {
        message: `Derivación ${nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'} correctamente.`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de derivación. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado de la derivación.',
      );
    }
  }
}
