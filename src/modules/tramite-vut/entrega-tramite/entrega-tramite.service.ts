import {
  BadRequestException,
  InternalServerErrorException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  And,
  DataSource,
  FindOperator,
  FindOptionsWhere,
  ILike,
  LessThan,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

import { mapearRespuestaEntrega } from './util/map-response-entrega.util';

import { TramiteService } from 'src/modules/tramite/tramite/tramite.service';
import { Entrega } from './entities/entrega-tramite.entity';
import { CreateEntregaDto } from './dto/create-entrega-tramite.dto';
import {
  EntregaMessageResponse,
  EntregaResponse,
} from './interface/entrega-response.interface';
import { QueryEntregaDto } from './dto/query-entrega-tramite.dto';

/**
 * Servicio: EntregaService
 * Descripción:
 * Gestiona el registro, consulta y estado lógico de las
 * constancias de entrega de documentos.
 *
 * Desarrollado por: Missael Apaza
 */
@Injectable()
export class EntregaService {
  private readonly logger = new Logger(EntregaService.name);

  constructor(
    @InjectRepository(Entrega)
    private readonly entregaRepository: Repository<Entrega>,

    private readonly tramiteService: TramiteService,

    private readonly dataSource: DataSource,
  ) {}

  // REGISTRAR ENTREGA

  async crear(
    dto: CreateEntregaDto,
    idUsuario: string,
  ): Promise<EntregaMessageResponse> {
    const entregaExistente = await this.entregaRepository.findOne({
      where: {
        tramite_id: dto.tramite_id,
        estado: 'ACTIVO',
      },
    });

    if (entregaExistente) {
      throw new BadRequestException(
        'El trámite ya cuenta con una entrega final registrada',
      );
    }
    try {
      // Validar que el expediente exista.
      const tramite = await this.tramiteService.buscarPorId(dto.tramite_id);

      // Validar que el expediente esté activo.
      if (tramite.estado !== 'ACTIVO') {
        throw new BadRequestException(
          'No se puede registrar la entrega de un trámite inactivo',
        );
      }

      // Validar los datos del receptor cuando no es el titular.
      if (!dto.es_titular) {
        if (!dto.ci_receptor?.trim()) {
          throw new BadRequestException(
            'Debe registrar el documento de identidad del receptor',
          );
        }

        if (!dto.poder_o_respaldo?.trim()) {
          throw new BadRequestException(
            'Debe registrar el poder o documento de respaldo del receptor',
          );
        }
      }

      await this.dataSource.transaction(async (manager) => {
        const repository = manager.getRepository(Entrega);

        const fechaActual = new Date();

        const nuevaEntrega = repository.create({
          tramite_id: dto.tramite_id,
          fecha_entrega: fechaActual,
          nombre_receptor: dto.nombre_receptor.trim(),
          ci_receptor: dto.ci_receptor?.trim() || null,
          es_titular: dto.es_titular,
          poder_o_respaldo: dto.poder_o_respaldo?.trim() || null,
          entregado_por_id: idUsuario,
          observacion: dto.observacion?.trim() || null,
          estado: 'ACTIVO',

          usuario_created_id: idUsuario,
          usuario_update_id: null,
          usuario_delete_id: null,

          createdAt: fechaActual,
          updatedAt: fechaActual,
          deletedAt: null,
        });

        return repository.save(nuevaEntrega);
      });

      return {
        message: 'Se realizó la entrega correctamente',
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(
        `Error al registrar entrega: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al registrar la entrega',
      );
    }
  }

  // LISTAR ENTREGAS CON FILTROS Y PAGINACIÓN

  async listar(
    query: QueryEntregaDto,
  ): Promise<PaginatedResponse<EntregaResponse>> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'DESC',
        search,
        startDate,
        endDate,
        status = 'ACTIVO',
        tramite_id,
      } = query;

      const pagina = Math.max(1, Number(page) || 1);
      const limite = Math.max(1, Number(limit) || 10);
      const skip = (pagina - 1) * limite;

      const columnasPermitidas: Record<string, keyof Entrega> = {
        fecha_entrega: 'fecha_entrega',
        nombre_receptor: 'nombre_receptor',
        ci_receptor: 'ci_receptor',
        estado: 'estado',
        createdAt: 'createdAt',
      };

      const columnaOrden = columnasPermitidas[sortBy] ?? 'createdAt';

      const orden: 'ASC' | 'DESC' =
        sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      const filtros: FindOptionsWhere<Entrega> = {};

      // FILTRO POR ESTADO
      if (status !== 'TODOS') {
        filtros.estado = status;
      }

      // FILTRO POR TRÁMITE
      if (tramite_id) {
        filtros.tramite_id = tramite_id;
      }

      // FILTRO POR RANGO DE FECHAS
      if (startDate || endDate) {
        const condicionesFecha: FindOperator<Date>[] = [];

        let fechaInicio: Date | undefined;
        let fechaFin: Date | undefined;

        // VALIDAR FECHA INICIAL
        if (startDate) {
          fechaInicio = new Date(startDate);

          if (Number.isNaN(fechaInicio.getTime())) {
            throw new BadRequestException(
              'La fecha inicial no tiene un formato válido',
            );
          }
        }

        // VALIDAR FECHA FINAL
        if (endDate) {
          fechaFin = new Date(endDate);

          if (Number.isNaN(fechaFin.getTime())) {
            throw new BadRequestException(
              'La fecha final no tiene un formato válido',
            );
          }
        }

        // VALIDAR QUE LA FECHA INICIAL NO SEA POSTERIOR A LA FINAL
        if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
          throw new BadRequestException(
            'La fecha inicial no puede ser posterior a la fecha final',
          );
        }

        // CONDICIÓN DE FECHA INICIAL
        if (fechaInicio) {
          condicionesFecha.push(MoreThanOrEqual(fechaInicio));
        }

        // CONDICIÓN DE FECHA FINAL
        if (fechaFin) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(endDate!)) {
            fechaFin.setUTCDate(fechaFin.getUTCDate() + 1);
            condicionesFecha.push(LessThan(fechaFin));
          } else {
            condicionesFecha.push(LessThanOrEqual(fechaFin));
          }
        }

        filtros.fecha_entrega =
          condicionesFecha.length === 2
            ? And(condicionesFecha[0], condicionesFecha[1])
            : condicionesFecha[0];
      }

      // FILTRO POR BÚSQUEDA
      let where: FindOptionsWhere<Entrega> | FindOptionsWhere<Entrega>[] =
        filtros;

      if (search?.trim()) {
        const termino = `%${search.trim()}%`;

        where = [
          {
            ...filtros,
            nombre_receptor: ILike(termino),
          },
          {
            ...filtros,
            ci_receptor: ILike(termino),
          },
          {
            ...filtros,
            poder_o_respaldo: ILike(termino),
          },
        ];
      }

      // CONSULTA CON PAGINACIÓN
      const [entregas, total] = await this.entregaRepository.findAndCount({
        where,
        order: {
          [columnaOrden]: orden,
        },
        skip,
        take: limite,
      });

      const totalPages = Math.ceil(total / limite);

      return {
        items: entregas.map(mapearRespuestaEntrega),
        pagination: {
          total,
          page: pagina,
          limit: limite,
          totalPages,
          hasNextPage: pagina < totalPages,
          hasPreviousPage: pagina > 1,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Error al listar entregas: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al obtener las entregas',
      );
    }
  }

  // BUSCAR ENTREGA POR ID

  async buscarPorId(id: string): Promise<EntregaResponse> {
    try {
      const entrega = await this.entregaRepository.findOne({
        where: {
          id,
          estado: 'ACTIVO',
        },
      });

      if (!entrega) {
        throw new NotFoundException('Entrega no encontrada');
      }

      return mapearRespuestaEntrega(entrega);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al buscar entrega: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al buscar la entrega',
      );
    }
  }

  // BUSCAR ENTREGAS POR TRÁMITE

  async buscarPorTramite(tramiteId: string): Promise<EntregaResponse[]> {
    try {
      await this.tramiteService.buscarPorId(tramiteId);

      const entregas = await this.entregaRepository.find({
        where: {
          tramite_id: tramiteId,
          estado: 'ACTIVO',
        },
        order: {
          fecha_entrega: 'DESC',
        },
      });

      return entregas.map(mapearRespuestaEntrega);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al buscar entregas por trámite: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al obtener las entregas del trámite',
      );
    }
  }

  // CAMBIAR ESTADO

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<EntregaMessageResponse> {
    try {
      const entrega = await this.entregaRepository.findOne({
        where: { id },
      });

      if (!entrega) {
        throw new NotFoundException('Entrega no encontrada');
      }

      const fechaActual = new Date();

      if (entrega.estado === 'ACTIVO') {
        entrega.estado = 'INACTIVO';
        entrega.usuario_delete_id = idUsuario;
        entrega.deletedAt = fechaActual;
        entrega.usuario_update_id = null;
      } else {
        entrega.estado = 'ACTIVO';
        entrega.usuario_update_id = idUsuario;
        entrega.updatedAt = fechaActual;
        entrega.usuario_delete_id = null;
        entrega.deletedAt = null;
      }

      await this.entregaRepository.save(entrega);

      return {
        message:
          entrega.estado === 'ACTIVO'
            ? 'Entrega activada correctamente'
            : 'Entrega dada de baja correctamente',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al cambiar estado de entrega: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al cambiar el estado de la entrega',
      );
    }
  }
}
