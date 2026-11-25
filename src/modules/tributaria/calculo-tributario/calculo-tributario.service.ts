import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, IsNull, Repository } from 'typeorm';

import { CalculoTributario } from './entities/calculo-tributario.entity';
import { Transmision } from '../transmision/entities/transmision.entity';
import { Alicuota } from '../alicuota/entities/alicuota.entity';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { CreateCalculoTributarioDto } from './dto/create-calculo-tributario.dto';
import { UpdateCalculoTributarioDto } from './dto/update-calculo-tributario.dto';
import { QueryCalculoTributarioDto } from './dto/query-calculo-tributario.dto';
import {
  CalculoTributarioCreateResponse,
  CalculoTributarioMessageResponse,
  CalculoTributarioResponse,
} from './interface/calculo-tributario-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { mapearRespuesta } from './util/map-response-calculo-tributario.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

/**
 * Módulo: Tributaria - Cálculo Tributario
 * Archivo: calculo-tributario.service.ts
 * Descripción:
 * Lógica de negocio para gestionar cálculos tributarios versionados.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class CalculoTributarioService {
  private readonly logger = new Logger(CalculoTributarioService.name);

  constructor(
    @InjectRepository(CalculoTributario)
    private readonly calculoRepository: Repository<CalculoTributario>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(Alicuota)
    private readonly alicuotaRepository: Repository<Alicuota>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
  ) {}

  private async validarReferencias(
    dto: CreateCalculoTributarioDto,
  ): Promise<void> {
    const transmision = await this.transmisionRepository.findOne({
      where: { id: dto.transmision_id },
    });
    if (!transmision) {
      throw new BadRequestException('No existe la transmisión indicada.');
    }

    const alicuota = await this.alicuotaRepository.findOne({
      where: { id: dto.alicuota_id },
    });
    if (!alicuota) {
      throw new BadRequestException('No existe la alícuota indicada.');
    }

    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    if (transmision.subtipo_tramite_id !== dto.subtipo_tramite_id) {
      throw new BadRequestException(
        'El subtipo de trámite de la transmisión no coincide con el indicado.',
      );
    }

    if (alicuota.tipo_tramite_id !== subtipo.tipo_tramite_id) {
      throw new BadRequestException(
        'El tipo de trámite de la alícuota no coincide con el subtipo de la transmisión.',
      );
    }
  }

  async crear(
    dto: CreateCalculoTributarioDto,
    idUsuario: string,
  ): Promise<CalculoTributarioCreateResponse> {
    await this.validarReferencias(dto);

    // Versionado: marcar cálculos anteriores como no vigentes
    await this.calculoRepository.update(
      { transmision_id: dto.transmision_id, vigente: true },
      { vigente: false },
    );

    const entidad = this.calculoRepository.create({
      ...dto,
      vigente: dto.vigente ?? true,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.calculoRepository.save(entidad);
      return {
        message: 'Cálculo tributario registrado correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      this.logger.error(
        `Error al crear cálculo. Transmisión: ${dto.transmision_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryCalculoTributarioDto,
  ): Promise<PaginatedResponse<CalculoTributarioResponse>> {
    const {
      page = 1,
      limit = 10,
      transmision_id,
      alicuota_id,
      vigente,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof CalculoTributario> = {
      createdAt: 'createdAt',
      fecha_calculo: 'fecha_calculo',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'fecha_calculo';

    const filtros: FindOptionsWhere<CalculoTributario> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (transmision_id) {
      filtros.transmision_id = transmision_id;
    }

    if (alicuota_id) {
      filtros.alicuota_id = alicuota_id;
    }

    if (vigente !== undefined) {
      filtros.vigente = vigente;
    }

    try {
      const [entidades, total] = await this.calculoRepository.findAndCount({
        where: filtros,
        relations: {
          transmision: true,
          alicuota: true,
          subtipo_tramite: true,
          usuario: true,
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: { [campoOrdenamiento]: sortOrder ?? 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      });

      const totalPages = Math.ceil(total / limit);

      return {
        items: entidades.map((e) => mapearRespuesta(e)),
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
        `Error al listar cálculos. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<CalculoTributarioResponse> {
    const entidad = await this.calculoRepository.findOne({
      where: { id },
      relations: {
        transmision: true,
        alicuota: true,
        subtipo_tramite: true,
        usuario: true,
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el cálculo tributario solicitado.',
      );
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateCalculoTributarioDto,
    idUsuario: string,
  ): Promise<CalculoTributarioMessageResponse> {
    const entidad = await this.calculoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el cálculo tributario solicitado.',
      );
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar un cálculo inactivo.',
      );
    }

    if (dto.vigente !== undefined) {
      if (dto.vigente === true && !entidad.vigente) {
        await this.calculoRepository.update(
          { transmision_id: entidad.transmision_id, vigente: true },
          { vigente: false },
        );
      }
      entidad.vigente = dto.vigente;
    }

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.calculoRepository.save(entidad);
    return {
      message: 'Cálculo tributario actualizado correctamente.',
    };
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<CalculoTributarioMessageResponse> {
    const entidad = await this.calculoRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException(
        'No se encontró el cálculo tributario solicitado.',
      );
    }

    const nuevoEstado = entidad.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    entidad.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      entidad.deletedAt = new Date();
      entidad._user_delete = idUsuario;
      entidad.usuario_eliminador = { id: idUsuario } as Usuario;
    } else {
      entidad.deletedAt = null;
      entidad._user_delete = null;
      entidad.usuario_eliminador = null;
    }

    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    await this.calculoRepository.save(entidad);

    return {
      message: `Cálculo tributario ${
        nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
      } correctamente.`,
    };
  }

  /*
  Nombre del método: validarCalculoTrib
  Descripción: Verifica si existe un cálculo tributario con el UUID proporcionado.
               Devuelve true si existe (y no está dado de baja lógica), false en caso contrario.
  Parámetros:
    - id: string (UUID del cálculo)
  Respuestas posibles:
    - true: El cálculo existe y está ACTIVO.
    - false: El cálculo no existe o está INACTIVO/dado de baja.
  Fecha de creación: 2026-11-16
  Autor: Ronald
  */
  async validarCalculoTrib(id: string): Promise<boolean> {
    const existe = await this.calculoRepository.findOne({
      where: { id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    return !!existe;
  }

  async obtenerCalculoTributarioActivo(id: string): Promise<CalculoTributario> {
    const calculo = await this.calculoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe un cálculo tributario activo con ese identificador.',
      );
    }

    return calculo;
  }
}
