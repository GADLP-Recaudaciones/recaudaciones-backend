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
  EntityManager,
  FindOptionsWhere,
  ILike,
  IsNull,
  Repository,
} from 'typeorm';

import { Liquidacion } from './entities/liquidacion.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { CreateLiquidacionDto } from './dto/create-liquidacion.dto';
import { QueryLiquidacionDto } from './dto/query-liquidacion.dto';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { LiquidacionDetalleService } from '../liquidicacion-detalle/liquidicacion-detalle.service';
import {
  LiquidacionResponse,
  LiquidacionCreadaResponse,
  LiquidacionMessageResponse,
} from './interface/liquidacion-response.interface';
import { mapearRespuesta } from './util/map-response-liquidacion.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';

@Injectable()
export class LiquidacionService {
  private readonly logger = new Logger(LiquidacionService.name);

  constructor(
    @InjectRepository(Liquidacion)
    private readonly liquidacionRepository: Repository<Liquidacion>,
    private readonly dataSource: DataSource,
    private readonly detalleService: LiquidacionDetalleService,
  ) {}

  private async generarNumero(
    manager: EntityManager,
    gestion: number,
  ): Promise<string> {
    await manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
      73522,
      gestion,
    ]);

    const repositorio = manager.getRepository(Liquidacion);

    const ultimaLiquidacion = await repositorio
      .createQueryBuilder('liquidacion')
      .where('liquidacion.nro_liquidacion LIKE :prefijo', {
        prefijo: `${gestion}-%`,
      })
      .orderBy('liquidacion.nro_liquidacion', 'DESC')
      .getOne();

    let correlativo = 1;

    if (ultimaLiquidacion) {
      const partes = ultimaLiquidacion.nro_liquidacion.split('-');
      const ultimoNumero = Number(partes[1]);

      if (Number.isInteger(ultimoNumero) && ultimoNumero > 0) {
        correlativo = ultimoNumero + 1;
      }
    }

    return `${gestion}-${String(correlativo).padStart(6, '0')}`;
  }

  async crear(
    dto: CreateLiquidacionDto,
    idUsuario: string,
  ): Promise<LiquidacionCreadaResponse> {
    try {
      const liquidacion = await this.dataSource.transaction(async (manager) => {
        const tramiteRepository = manager.getRepository(Tramite);

        const tramite = await tramiteRepository.findOne({
          where: { id: dto.tramites_id, estado: 'ACTIVO', deletedAt: IsNull() },
        });

        if (!tramite) {
          throw new NotFoundException(
            'No existe un trámite activo con ese ID.',
          );
        }

        const ahora = new Date();
        const gestion = ahora.getFullYear();
        const nroLiquidacion = await this.generarNumero(manager, gestion);
        const repositorio = manager.getRepository(Liquidacion);

        const nuevaLiquidacion = repositorio.create({
          tramites_id: tramite.id,
          usuarios_id: dto.usuarios_id,
          usuarios_created_id: idUsuario,
          usuarios_update_id: null,
          usuarios_delete_id: null,
          nro_liquidacion: nroLiquidacion,
          fecha_liquidacion: ahora,
          monto_total: '0.00',
          forma_pago: dto.forma_pago ?? null,
          glosa: dto.glosa ?? null,
          anulado: false,
          motivo_anulacion: null,
          observaciones: dto.observaciones ?? null,
          estado: 'ACTIVO',
          createdAt: ahora,
          updatedAt: ahora,
          deletedAt: null,
          tramite: { id: tramite.id } as Tramite,
          usuario: { id: dto.usuarios_id } as Usuario,
          usuarioCreador: { id: idUsuario } as Usuario,
        });

        const guardada = await repositorio.save(nuevaLiquidacion);

        await this.detalleService.crearEnTransaccion(
          manager,
          guardada.id,
          dto.detalles,
          idUsuario,
          guardada.fecha_liquidacion,
        );

        const resultado = await repositorio.findOne({
          where: { id: guardada.id },
          relations: {
            tramite: true,
            usuario: true,
            usuarioCreador: true,
            detalles: { arancelDetalle: true, tarifa: true },
          },
        });

        if (!resultado) {
          throw new InternalServerErrorException(
            'No se pudo recuperar la liquidación registrada.',
          );
        }

        return resultado;
      });

      return {
        message: 'Liquidación registrada correctamente.',
        data: mapearRespuesta(liquidacion),
      };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El número de liquidación ya se encuentra registrado.',
        );
      }

      this.logger.error(
        'Error al crear liquidación.',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la liquidación.',
      );
    }
  }

  async listar(
    query: QueryLiquidacionDto,
  ): Promise<PaginatedResponse<LiquidacionResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      search,
      status,
      startDate,
      endDate,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: 'createdAt',
      fecha_liquidacion: 'fecha_liquidacion',
      nro_liquidacion: 'nro_liquidacion',
      monto_total: 'monto_total',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtrosBase: FindOptionsWhere<Liquidacion> = {
      deletedAt: IsNull(),
      ...(status && status !== 'TODOS'
        ? { estado: status }
        : !status
          ? { estado: 'ACTIVO' }
          : {}),
    };

    if (startDate || endDate) {
      const fechaInicio = startDate
        ? new Date(`${startDate}T00:00:00`)
        : new Date('1900-01-01T00:00:00');
      const fechaFin = endDate
        ? new Date(`${endDate}T23:59:59.999`)
        : new Date('2999-12-31T23:59:59.999');

      filtrosBase.fecha_liquidacion = Between(fechaInicio, fechaFin);
    }

    const condiciones: FindOptionsWhere<Liquidacion>[] = [];

    if (search?.trim()) {
      const termino = `%${search.trim()}%`;
      condiciones.push(
        { ...filtrosBase, nro_liquidacion: ILike(termino) },
        { ...filtrosBase, glosa: ILike(termino) },
        { ...filtrosBase, tramite: { nro_tramite: ILike(termino) } },
      );
    } else {
      condiciones.push(filtrosBase);
    }

    try {
      const [liquidaciones, total] =
        await this.liquidacionRepository.findAndCount({
          where: condiciones,
          relations: { tramite: true, usuario: true },
          order: { [campoOrdenamiento]: sortOrder },
          skip: (page - 1) * limit,
          take: limit,
        });

      const items = liquidaciones.map((l) => mapearRespuesta(l));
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
    } catch (error) {
      this.logger.error(
        `Error al listar liquidaciones. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<LiquidacionResponse> {
    const liquidacion = await this.liquidacionRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: {
        tramite: true,
        usuario: true,
        usuarioCreador: true,
        usuarioActualizador: true,
        detalles: { arancelDetalle: true, tarifa: true },
      },
    });

    if (!liquidacion) {
      throw new NotFoundException('No existe una liquidación con ese ID.');
    }

    this.logger.log(`Liquidación encontrada. ID: ${id}`);
    return mapearRespuesta(liquidacion);
  }

  async buscarPorTramite(tramiteId: string): Promise<LiquidacionResponse[]> {
    const liquidaciones = await this.liquidacionRepository.find({
      where: { tramites_id: tramiteId, deletedAt: IsNull() },
      relations: {
        tramite: true,
        usuario: true,
        detalles: { arancelDetalle: true, tarifa: true },
      },
      order: { fecha_liquidacion: 'DESC' },
    });

    return liquidaciones.map((l) => mapearRespuesta(l));
  }

  async anular(
    id: string,
    motivo: string,
    idUsuario: string,
  ): Promise<LiquidacionMessageResponse> {
    if (!motivo?.trim()) {
      throw new BadRequestException('El motivo de anulación es obligatorio.');
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        const repositorio = manager.getRepository(Liquidacion);

        const liquidacion = await repositorio.findOne({
          where: { id, deletedAt: IsNull() },
        });

        if (!liquidacion) {
          throw new NotFoundException('No existe una liquidación con ese ID.');
        }

        if (liquidacion.anulado) {
          throw new BadRequestException(
            'La liquidación ya se encuentra anulada.',
          );
        }

        const ahora = new Date();
        liquidacion.anulado = true;
        liquidacion.motivo_anulacion = motivo.trim();
        liquidacion.estado = 'INACTIVO';
        liquidacion.updatedAt = ahora;
        liquidacion.usuarios_update_id = idUsuario;
        liquidacion.usuarios_delete_id = idUsuario;
        liquidacion.deletedAt = ahora;

        await repositorio.save(liquidacion);
      });

      return { message: 'Liquidación anulada correctamente.' };
    } catch (error: unknown) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(
        'Error al anular liquidación.',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo anular la liquidación.',
      );
    }
  }
}
