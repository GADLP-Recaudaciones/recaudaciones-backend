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

import { RequisitoEntregado } from './entities/requisito-entregado.entity';
import { CreateRequisitoEntregadoDto } from './dto/create-requisito-entregado.dto';
import { UpdateRequisitoEntregadoDto } from './dto/update-requisito-entregado.dto';
import { QueryRequisitoEntregadoDto } from './dto/query-requisito-entregado.dto';

import {
  RequisitoEntregadoMessageResponse,
  RequisitoEntregadoResponse,
} from './interface/requisito-entregado-response.interface';

import { mapearRespuesta } from './util/map-response-requisito-entregado.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Injectable()
export class RequisitoEntregadoService {
  private readonly logger = new Logger(RequisitoEntregadoService.name);

  constructor(
    @InjectRepository(RequisitoEntregado)
    private readonly requisitoEntregadoRepository: Repository<RequisitoEntregado>,
  ) {}

  async crear(
    dto: CreateRequisitoEntregadoDto,
    idUsuario: string,
  ): Promise<RequisitoEntregadoMessageResponse> {
    const existe = await this.requisitoEntregadoRepository.findOne({
      where: {
        tramite_id: dto.tramite_id,
        arancel_requisito_id: dto.arancel_requisito_id,
      },
    });

    if (existe) {
      throw new ConflictException(
        'Este requisito ya se encuentra registrado para el trámite',
      );
    }

    const requisitoEntregado = this.requisitoEntregadoRepository.create({
      ...dto,
      entregado: false,
      estado: 'ACTIVO',
      usuarioCreador: { id: idUsuario },
    });

    try {
      await this.requisitoEntregadoRepository.save(requisitoEntregado);

      return {
        message: 'Requisito registrado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Este requisito ya se encuentra registrado para el trámite',
        );
      }

      this.logger.error(
        `Error al crear requisito entregado. Trámite: ${dto.tramite_id}, Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar el requisito',
      );
    }
  }

  async listar(
    query: QueryRequisitoEntregadoDto,
  ): Promise<PaginatedResponse<RequisitoEntregadoResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      search,
      startDate,
      endDate,
      status,
      tramite_id,
      arancel_requisito_id,
      entregado,
    } = query;

    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    const camposOrdenamiento: Record<string, string> = {
      createdAt: '_created_at',
      updatedAt: '_updated_at',
      entregado: 'entregado',
      estado: 'estado',
      fecha_verificacion: 'fecha_verificacion',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido.',
      );
    }

    const where: FindOptionsWhere<RequisitoEntregado> = {};

    if (status && status !== 'TODOS') {
      where.estado = status;
    } else if (!status) {
      where.estado = 'ACTIVO';
    }

    if (tramite_id) {
      where.tramite_id = tramite_id;
    }

    if (arancel_requisito_id) {
      where.arancel_requisito_id = arancel_requisito_id;
    }

    if (entregado !== undefined) {
      where.entregado = entregado;
    }

    if (startDate && endDate) {
      where.createdAt = Between(
        new Date(`${startDate}T00:00:00`),
        new Date(`${endDate}T23:59:59.999`),
      );
    } else if (startDate) {
      where.createdAt = MoreThanOrEqual(new Date(`${startDate}T00:00:00`));
    } else if (endDate) {
      where.createdAt = LessThanOrEqual(new Date(`${endDate}T23:59:59.999`));
    }

    const whereFinal: FindOptionsWhere<RequisitoEntregado>[] = search?.trim()
      ? [{ ...where, observacion: ILike(`%${search.trim()}%`) }]
      : [where];

    const skip = (page - 1) * limit;

    try {
      const [registros, total] =
        await this.requisitoEntregadoRepository.findAndCount({
          where: whereFinal,
          relations: {
            usuarioCreador: true,
            usuarioActualizador: true,
            usuarioVerificador: true,
          },
          order: {
            [campoOrdenamiento]: sortOrder,
          },
          skip,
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
        `Error al listar requisitos entregados. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener los requisitos entregados',
      );
    }
  }

  async buscarPorId(id: string): Promise<RequisitoEntregadoResponse> {
    const requisitoEntregado = await this.requisitoEntregadoRepository.findOne({
      where: { id },
      relations: {
        usuarioCreador: true,
        usuarioActualizador: true,
        usuarioVerificador: true,
      },
    });

    if (!requisitoEntregado) {
      throw new NotFoundException(
        'No existe un requisito entregado con ese identificador',
      );
    }

    return mapearRespuesta(requisitoEntregado);
  }

  async listarPorTramite(
    tramiteId: string,
  ): Promise<RequisitoEntregadoResponse[]> {
    const registros = await this.requisitoEntregadoRepository.find({
      where: {
        tramite_id: tramiteId,
        estado: 'ACTIVO',
      },
      relations: {
        usuarioCreador: true,
        usuarioActualizador: true,
        usuarioVerificador: true,
      },
      order: {
        createdAt: 'ASC',
      },
    });

    return registros.map((registro) => mapearRespuesta(registro));
  }

  async actualizar(
    id: string,
    dto: UpdateRequisitoEntregadoDto,
    idUsuario: string,
  ): Promise<RequisitoEntregadoMessageResponse> {
    const requisitoEntregado = await this.requisitoEntregadoRepository.findOne({
      where: { id },
    });

    if (!requisitoEntregado) {
      throw new NotFoundException(
        'No existe un requisito entregado con ese identificador',
      );
    }

    if (
      requisitoEntregado.estado !== 'ACTIVO' ||
      requisitoEntregado.deletedAt
    ) {
      throw new ConflictException(
        'No se puede actualizar un requisito inactivo',
      );
    }

    if (dto.observacion !== undefined) {
      requisitoEntregado.observacion = dto.observacion;
    }

    if (dto.entregado !== undefined) {
      requisitoEntregado.entregado = dto.entregado;

      if (dto.entregado) {
        requisitoEntregado.verificado_por = idUsuario;
        requisitoEntregado.usuarioVerificador = { id: idUsuario } as Usuario;
        requisitoEntregado.fecha_verificacion = new Date();
      } else {
        requisitoEntregado.verificado_por = null;
        requisitoEntregado.usuarioVerificador = null;
        requisitoEntregado.fecha_verificacion = null;
      }
    }

    requisitoEntregado.usuarioActualizador = { id: idUsuario } as Usuario;
    requisitoEntregado.updatedAt = new Date();

    try {
      await this.requisitoEntregadoRepository.save(requisitoEntregado);

      return {
        message: 'Requisito entregado actualizado correctamente',
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al actualizar requisito entregado. ID: ${id}, Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el requisito entregado',
      );
    }
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<RequisitoEntregadoMessageResponse> {
    const requisitoEntregado = await this.requisitoEntregadoRepository.findOne({
      where: { id },
    });

    if (!requisitoEntregado) {
      throw new NotFoundException(
        'No existe un requisito entregado con ese identificador',
      );
    }

    const nuevoEstado =
      requisitoEntregado.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    requisitoEntregado.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      requisitoEntregado.usuarioEliminador = { id: idUsuario } as Usuario;
      requisitoEntregado.deletedAt = new Date();
      requisitoEntregado.usuarioActualizador = null;
    } else {
      requisitoEntregado.usuarioActualizador = { id: idUsuario } as Usuario;
      requisitoEntregado.updatedAt = new Date();
      requisitoEntregado.usuarioEliminador = null;
      requisitoEntregado.deletedAt = null;
    }

    try {
      await this.requisitoEntregadoRepository.save(requisitoEntregado);

      return {
        message: `Requisito ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del requisito entregado. ID: ${id}, Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del requisito entregado',
      );
    }
  }
}
