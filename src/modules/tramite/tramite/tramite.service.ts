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
  And,
  DataSource,
  FindOperator,
  FindOptionsWhere,
  ILike,
  IsNull,
  LessThan,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';

import { Tramite } from './entities/tramite.entity';

import { CreateTramiteDto } from './dto/create-tramite.dto';
import { UpdateTramiteDto } from './dto/update-tramite.dto';
import { QueryTramiteDto } from './dto/query-tramite.dto';

import { TramiteResponse } from './interface/tramite-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

import { mapearRespuesta } from './util/map-response-tramite.util';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { validarSolicitante } from './util/validacion-solicitante-tramite.util';

import { ArancelDetalleService } from 'src/modules/arancel/arancel-detalle/arancel-detalle.service';

@Injectable()
export class TramiteService {
  private readonly logger = new Logger(TramiteService.name);

  private readonly maxIntentos = 3;

  constructor(
    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,

    private readonly arancelDetalleService: ArancelDetalleService,

    private readonly dataSource: DataSource,
  ) {}

  async crear(
    dto: CreateTramiteDto,
    idUsuario: string,
  ): Promise<TramiteResponse> {
    validarSolicitante(dto);

    const gestion = new Date().getFullYear();

    for (let intento = 1; intento <= this.maxIntentos; intento++) {
      try {
        const tramite = await this.dataSource.transaction(
          'READ COMMITTED',
          async (manager) => {
            const repository = manager.getRepository(Tramite);

            await manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
              73521,
              gestion,
            ]);

            if (dto.arancel_det_id) {
              await this.arancelDetalleService.validarArancelTipo(
                dto.arancel_det_id,
                dto.tipo_tramite_id,
              );
            }

            const ultimoTramite = await repository.findOne({
              where: { gestion },
              order: { correlativo: 'DESC' },
              select: {
                id: true,
                correlativo: true,
              },
            });

            const correlativo = (ultimoTramite?.correlativo ?? 0) + 1;

            const nroTramite = `${gestion}-${String(correlativo).padStart(6, '0')}`;

            const nuevoTramite = repository.create({
              ...dto,
              gestion,
              correlativo,
              nro_tramite: nroTramite,
              estado_tramite: 'REGISTRADO',
              fecha_ingreso: new Date(),
              estado: 'ACTIVO',
              arancel_det_id: dto.arancel_det_id ?? null,
              usuario_creador_id: idUsuario,
            });

            return repository.save(nuevoTramite);
          },
        );

        const resultado = await this.tramiteRepository.findOne({
          where: { id: tramite.id },
          relations: {
            usuario_creador: true,
            usuario_actualizador: true,
          },
        });

        if (!resultado) {
          throw new InternalServerErrorException(
            'No se pudo recuperar el trámite registrado',
          );
        }

        return mapearRespuesta(resultado);
      } catch (error) {
        if (esErrorDuplicado(error)) {
          throw new ConflictException(
            'Ya existe un trámite con los datos generados',
          );
        }

        this.logger.error(
          `Error al crear trámite: ${(error as Error).message}`,
          (error as Error).stack,
        );

        throw new InternalServerErrorException(
          'Ocurrió un error al registrar el trámite',
        );
      }
    }

    throw new ConflictException(
      'No se pudo generar el número de trámite. Intente nuevamente',
    );
  }

  // LISTAR TRÁMITES

  async listar(
    query: QueryTramiteDto,
  ): Promise<PaginatedResponse<TramiteResponse>> {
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
        gestion,
        tipo_tramite_id,
        estado_tramite,
        solicitante_natural_id,
        solicitante_juridica_id,
      } = query;

      const pagina = Math.max(1, Number(page) || 1);
      const limite = Math.max(1, Number(limit) || 10);
      const skip = (pagina - 1) * limite;

      const columnasPermitidas: Record<string, keyof Tramite> = {
        nro_tramite: 'nro_tramite',
        gestion: 'gestion',
        correlativo: 'correlativo',
        nombre_solicitante: 'nombre_solicitante',
        fecha_ingreso: 'fecha_ingreso',
        estado: 'estado',
        estado_tramite: 'estado_tramite',
        createdAt: 'createdAt',
      };

      const columnaOrden = columnasPermitidas[sortBy] ?? 'createdAt';

      const orden: 'ASC' | 'DESC' =
        sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      const filtros: FindOptionsWhere<Tramite> = {};

      if (status !== 'TODOS') {
        filtros.estado = status;
      }

      if (gestion) {
        filtros.gestion = Number(gestion);
      }

      if (tipo_tramite_id) {
        filtros.tipo_tramite_id = tipo_tramite_id;
      }

      if (estado_tramite) {
        filtros.estado_tramite = estado_tramite;
      }

      if (solicitante_natural_id) {
        filtros.solicitante_natural_id = solicitante_natural_id;
      }

      if (solicitante_juridica_id) {
        filtros.solicitante_juridica_id = solicitante_juridica_id;
      }

      if (startDate || endDate) {
        const condicionesFecha: FindOperator<Date>[] = [];

        if (startDate) {
          const fechaInicio = new Date(startDate);

          if (Number.isNaN(fechaInicio.getTime())) {
            throw new BadRequestException(
              'La fecha inicial no tiene un formato válido',
            );
          }

          condicionesFecha.push(MoreThanOrEqual(fechaInicio));
        }

        if (endDate) {
          const fechaFin = new Date(endDate);

          if (Number.isNaN(fechaFin.getTime())) {
            throw new BadRequestException(
              'La fecha final no tiene un formato válido',
            );
          }

          if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            fechaFin.setUTCDate(fechaFin.getUTCDate() + 1);
            condicionesFecha.push(LessThan(fechaFin));
          } else {
            condicionesFecha.push(LessThanOrEqual(fechaFin));
          }
        }

        filtros.fecha_ingreso =
          condicionesFecha.length === 2
            ? And(condicionesFecha[0], condicionesFecha[1])
            : condicionesFecha[0];
      }

      let where: FindOptionsWhere<Tramite> | FindOptionsWhere<Tramite>[] =
        filtros;

      if (search?.trim()) {
        const termino = `%${search.trim()}%`;

        where = [
          { ...filtros, nro_tramite: ILike(termino) },
          { ...filtros, nombre_solicitante: ILike(termino) },
          { ...filtros, cod_ci: ILike(termino) },
        ];
      }

      const [tramites, total] = await this.tramiteRepository.findAndCount({
        where,
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: {
          [columnaOrden]: orden,
        },
        skip,
        take: limite,
      });

      const totalPages = Math.ceil(total / limite);

      return {
        items: tramites.map(mapearRespuesta),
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
        `Error al listar trámites: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al obtener los trámites',
      );
    }
  }

  // BUSCAR POR ID

  async buscarPorId(id: string): Promise<TramiteResponse> {
    try {
      const tramite = await this.tramiteRepository.findOne({
        where: { id },
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
      });

      if (!tramite) {
        throw new NotFoundException('Trámite no encontrado');
      }

      return mapearRespuesta(tramite);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(`Error al buscar trámite: ${(error as Error).message}`);

      throw new InternalServerErrorException(
        'Ocurrió un error al buscar el trámite',
      );
    }
  }

  // BUSCAR POR NÚMERO

  async buscarPorNumero(nroTramite: string): Promise<TramiteResponse> {
    try {
      const tramite = await this.tramiteRepository.findOne({
        where: {
          nro_tramite: nroTramite.trim(),
        },
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
      });

      if (!tramite) {
        throw new NotFoundException(
          `No se encontró el trámite con número ${nroTramite}`,
        );
      }

      return mapearRespuesta(tramite);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al buscar trámite por número: ${(error as Error).message}`,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al buscar el trámite por número',
      );
    }
  }

  // ACTUALIZAR TRÁMITE

  async actualizar(
    id: string,
    dto: UpdateTramiteDto,
    idUsuario: string,
  ): Promise<TramiteResponse> {
    try {
      const tramite = await this.tramiteRepository.findOne({
        where: { id },
      });

      if (!tramite) {
        throw new NotFoundException('Trámite no encontrado');
      }

      const camposNoModificables = [
        'id',
        'nro_tramite',
        'gestion',
        'correlativo',
        'createdAt',
        'updatedAt',
        'deletedAt',
        'usuario_creador_id',
        'usuario_creador',
      ];

      const datosActualizables = Object.fromEntries(
        Object.entries(dto).filter(
          ([campo]) => !camposNoModificables.includes(campo),
        ),
      ) as Partial<Tramite>;

      const datosCombinados = {
        ...tramite,
        ...datosActualizables,
      };

      validarSolicitante(datosCombinados);

      const arancelId = datosCombinados.arancel_det_id;
      const tipoTramiteId = datosCombinados.tipo_tramite_id;

      if (arancelId) {
        await this.arancelDetalleService.validarArancelTipo(
          arancelId,
          tipoTramiteId,
        );
      }

      Object.assign(tramite, datosActualizables);

      tramite.usuario_actualizador_id = idUsuario;
      tramite.updatedAt = new Date();

      const actualizado = await this.tramiteRepository.save(tramite);

      const resultado = await this.tramiteRepository.findOne({
        where: { id: actualizado.id },
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
      });

      if (!resultado) {
        throw new InternalServerErrorException(
          'No se pudo recuperar el trámite actualizado',
        );
      }

      return mapearRespuesta(resultado);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe un trámite con los datos proporcionados',
        );
      }

      this.logger.error(
        `Error al actualizar trámite: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al actualizar el trámite',
      );
    }
  }

  // CAMBIAR ESTADO

  async cambiarEstado(id: string, idUsuario: string): Promise<TramiteResponse> {
    try {
      const tramite = await this.tramiteRepository.findOne({
        where: { id },
      });

      if (!tramite) {
        throw new NotFoundException('Trámite no encontrado');
      }

      const nuevoEstado = tramite.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

      tramite.estado = nuevoEstado;

      if (nuevoEstado === 'INACTIVO') {
        tramite.usuario_eliminador_id = idUsuario;
        tramite.deletedAt = new Date();

        tramite.usuario_actualizador_id = null;
        tramite.updatedAt = null;
      } else {
        tramite.usuario_actualizador_id = idUsuario;
        tramite.updatedAt = new Date();

        tramite.usuario_eliminador_id = null;
        tramite.deletedAt = null;
      }

      await this.tramiteRepository.save(tramite);

      const resultado = await this.tramiteRepository.findOne({
        where: { id },
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
      });

      if (!resultado) {
        throw new InternalServerErrorException(
          'No se pudo recuperar el trámite actualizado',
        );
      }

      return mapearRespuesta(resultado);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error(
        `Error al cambiar estado del trámite: ${(error as Error).message}`,
        (error as Error).stack,
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al cambiar el estado del trámite',
      );
    }
  }

  // VALIDAR TRÁMITE PARA COTIZACIÓN

  async verificarTramiteActivo(id: string): Promise<void> {
    const tramite = await this.tramiteRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      select: {
        id: true,
        estado: true,
        deletedAt: true,
      },
    });

    if (!tramite) {
      throw new NotFoundException(
        'No se encontró un trámite activo para generar la cotización.',
      );
    }
  }

  async obtenerTramiteActivo(id: string): Promise<Tramite> {
    const tramite = await this.tramiteRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!tramite) {
      throw new NotFoundException(
        'No se encontró un trámite activo con el identificador proporcionado.',
      );
    }

    return tramite;
  }
}
