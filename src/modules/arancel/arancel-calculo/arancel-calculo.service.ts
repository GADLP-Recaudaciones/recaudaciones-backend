/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-calculo.service.ts
 * Descripción:
 * Servicio encargado de gestionar las configuraciones de cálculo
 * asociadas a los detalles de arancel.
 *
 * Desarrollado por: Missael Apaza - Fecha: 25/11/2026
 */

import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, IsNull, Repository } from 'typeorm';

import { ArancelCalculo } from './entities/arancel-calculo.entity';
import { ArancelDetalle } from '../arancel-detalle/entities/arancel-detalle.entity';

import { CreateArancelCalculoDto } from './dto/create-arancel-calculo.dto';
import { UpdateArancelCalculoDto } from './dto/update-arancel-calculo.dto';
import { QueryArancelCalculoDto } from './dto/query-arancel-calculo.dto';

import {
  ArancelCalculoResponse,
  ArancelCalculoMessageResponse,
} from './interface/arancel-calculo-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { mapearRespuesta } from './util/map-response-arancel-calculo.util';

@Injectable()
export class ArancelCalculoService {
  private readonly logger = new Logger(ArancelCalculoService.name);

  constructor(
    @InjectRepository(ArancelCalculo)
    private readonly arancelCalculoRepository: Repository<ArancelCalculo>,

    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,
  ) {}

  /*
   * Registrar una nueva configuración de cálculo.
   */
  async crear(
    dto: CreateArancelCalculoDto,
    idUsuario: string,
  ): Promise<ArancelCalculoMessageResponse> {
    // Validar que exista el detalle de arancel y esté activo.
    const arancelDetalle = await this.arancelDetalleRepository.findOne({
      where: {
        id: dto.arancel_detalle_id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!arancelDetalle) {
      throw new NotFoundException(
        'No existe un detalle de arancel activo con ese identificador',
      );
    }

    // Validar fechas de vigencia.
    if (dto.vigencia_hasta && dto.vigencia_hasta < dto.vigencia_desde) {
      throw new BadRequestException(
        'La fecha de finalización no puede ser anterior a la fecha de inicio',
      );
    }

    const calculo = this.arancelCalculoRepository.create({
      ...dto,
      vigencia_desde: new Date(dto.vigencia_desde),
      vigencia_hasta: dto.vigencia_hasta ? new Date(dto.vigencia_hasta) : null,
      estado: 'ACTIVO',
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_update: null,
      _user_delete: null,
    });

    try {
      await this.arancelCalculoRepository.save(calculo);

      return {
        message: 'Configuración de cálculo registrada correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'La configuración de cálculo ya se encuentra registrada',
        );
      }

      this.logger.error(
        `Error al crear configuración de cálculo. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo guardar el registro');
    }
  }

  /*
   * Listar configuraciones de cálculo con paginación y filtros.
   */
  async listar(
    query: QueryArancelCalculoDto,
  ): Promise<PaginatedResponse<ArancelCalculoResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
      sortOrder = 'DESC',
      search,
      status,
    } = query;

    const camposOrdenamiento: Record<string, keyof ArancelCalculo> = {
      _created_at: '_created_at',
      nombre: 'nombre',
      vigencia_desde: 'vigencia_desde',
      vigencia_hasta: 'vigencia_hasta',
      estado: 'estado',
    };

    const campoOrdenamiento = camposOrdenamiento[String(sortBy)];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const estado =
      status && status !== 'TODOS' ? status : !status ? 'ACTIVO' : undefined;

    const filtroBase: FindOptionsWhere<ArancelCalculo> = {};

    if (estado) {
      filtroBase.estado = estado;
    }

    filtroBase._deleted_at = IsNull();

    const where: FindOptionsWhere<ArancelCalculo>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      where.push({
        ...filtroBase,
        nombre: busqueda,
      });
    } else {
      where.push(filtroBase);
    }

    try {
      const [registros, total] =
        await this.arancelCalculoRepository.findAndCount({
          relations: {
            arancel_detalle: true,
            _user_created_relacion: true,
            _user_update_relacion: true,
            _user_delete_relacion: true,
          },
          where,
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
    } catch (error) {
      this.logger.error(
        `Error al listar configuraciones de cálculo. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /*
   * Buscar una configuración de cálculo por su identificador.
   */
  async buscarPorId(id: string): Promise<ArancelCalculoResponse> {
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
      relations: {
        arancel_detalle: true,
        detalles: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe una configuración de cálculo con ese identificador',
      );
    }

    return mapearRespuesta(calculo);
  }

  /*
   * Actualizar una configuración de cálculo.
   */
  async actualizar(
    id: string,
    dto: UpdateArancelCalculoDto,
    idUsuario: string,
  ): Promise<ArancelCalculoMessageResponse> {
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe una configuración de cálculo con ese identificador',
      );
    }

    if (calculo.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede actualizar una configuración de cálculo inactiva',
      );
    }

    // Validar detalle de arancel cuando se modifica.
    if (dto.arancel_detalle_id) {
      const arancelDetalle = await this.arancelDetalleRepository.findOne({
        where: {
          id: dto.arancel_detalle_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      });

      if (!arancelDetalle) {
        throw new NotFoundException(
          'No existe un detalle de arancel activo con ese identificador',
        );
      }
    }

    const vigenciaDesde = dto.vigencia_desde ?? calculo.vigencia_desde;

    const vigenciaHasta =
      dto.vigencia_hasta !== undefined
        ? dto.vigencia_hasta
        : calculo.vigencia_hasta;

    if (vigenciaHasta && new Date(vigenciaHasta) < new Date(vigenciaDesde)) {
      throw new BadRequestException(
        'La fecha de finalización no puede ser anterior a la fecha de inicio',
      );
    }

    Object.assign(calculo, {
      ...dto,
      vigencia_desde: new Date(vigenciaDesde),
      vigencia_hasta: vigenciaHasta ? new Date(vigenciaHasta) : null,
    });

    calculo._user_update = idUsuario;
    calculo._user_update_relacion = {
      id: idUsuario,
    } as Usuario;
    calculo._updated_at = new Date();

    try {
      await this.arancelCalculoRepository.save(calculo);

      return {
        message: 'Configuración de cálculo actualizada correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'La configuración de cálculo ya se encuentra registrada',
        );
      }

      this.logger.error(
        `Error al actualizar configuración de cálculo. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el registro',
      );
    }
  }

  /*
   * Cambiar estado de una configuración de cálculo.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelCalculoMessageResponse> {
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        id,
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe una configuración de cálculo con ese identificador',
      );
    }

    const nuevoEstado = calculo.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    calculo.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      calculo._user_delete = idUsuario;
      calculo._user_delete_relacion = {
        id: idUsuario,
      } as Usuario;
      calculo._deleted_at = new Date();
    } else {
      calculo._user_delete = null;
      calculo._user_delete_relacion = null;
      calculo._deleted_at = null;

      calculo._user_update = idUsuario;
      calculo._user_update_relacion = {
        id: idUsuario,
      } as Usuario;
      calculo._updated_at = new Date();
    }

    try {
      await this.arancelCalculoRepository.save(calculo);

      return {
        message: `Configuración de cálculo ${
          nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
        } correctamente`,
      };
    } catch (error) {
      this.logger.error(
        `Error al cambiar estado de configuración de cálculo. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del registro',
      );
    }
  }

  /*
   * Calcular el arancel de protocolización según
   * el monto del contrato y los rangos configurados.
   */

  async calcular(
    arancelDetalleId: string,
    montoContrato: number,
  ): Promise<{ monto_a_pagar: number }> {
    // 2. Buscar el arancel por su identificador.
    const arancelDetalle = await this.arancelDetalleRepository.findOne({
      where: {
        id: arancelDetalleId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!arancelDetalle) {
      throw new NotFoundException(
        'El arancel no existe o se encuentra inactivo',
      );
    }

    // 3. Buscar la configuración de cálculo activa.
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        arancel_detalle_id: arancelDetalle.id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
      relations: {
        detalles: true,
      },
      order: {
        vigencia_desde: 'DESC',
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe una configuración de cálculo activa para este arancel',
      );
    }

    // 4. Obtener rangos activos.
    const detalles = calculo.detalles
      .filter(
        (detalle) =>
          detalle.estado === 'ACTIVO' && detalle._deleted_at === null,
      )
      .sort((a, b) => a.orden - b.orden);

    if (detalles.length === 0) {
      throw new NotFoundException(
        'La configuración no tiene rangos de cálculo activos',
      );
    }

    // 5. Validar parámetros numéricos de los rangos.
    for (const detalle of detalles) {
      const valores = [
        detalle.desde,
        detalle.monto_base,
        detalle.porcentaje_excedente,
      ];

      if (
        valores.some(
          (valor) => !Number.isFinite(Number(valor)) || Number(valor) < 0,
        )
      ) {
        throw new BadRequestException(
          'La configuración contiene parámetros de cálculo inválidos',
        );
      }

      if (
        detalle.hasta !== null &&
        (!Number.isFinite(Number(detalle.hasta)) ||
          Number(detalle.hasta) < Number(detalle.desde))
      ) {
        throw new BadRequestException(
          'La configuración contiene límites de rango inválidos',
        );
      }
    }

    // 6. Identificar el rango correspondiente.
    const rango = detalles.find((detalle) => {
      const desde = Number(detalle.desde);
      const hasta = detalle.hasta !== null ? Number(detalle.hasta) : null;

      return (
        montoContrato >= desde && (hasta === null || montoContrato <= hasta)
      );
    });

    if (!rango) {
      throw new BadRequestException(
        'El monto del contrato no corresponde a ningún rango configurado',
      );
    }

    // 7. Aplicar fórmula:
    // ((Monto contrato - Desde) * % excedente) + Monto base

    const desde = Number(rango.desde);
    const montoBase = Number(rango.monto_base);

    const porcentajeExcedente = Number(rango.porcentaje_excedente) / 100;

    const excedente = montoContrato - desde;

    const montoPagar = montoBase + excedente * porcentajeExcedente;

    // 8. Redondear a dos decimales.
    const montoFinal = Math.round((montoPagar + Number.EPSILON) * 100) / 100;

    // 9. Devolver resultado.
    return {
      monto_a_pagar: montoFinal,
    };
  }
  async tieneConfiguracion(
    arancelDetalleId: string,
  ): Promise<{ permite_calculo: boolean }> {
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        arancel_detalle_id: arancelDetalleId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    return {
      permite_calculo: !!calculo,
    };
  }
  async buscarPorArancelDetalle(
    arancelDetalleId: string,
  ): Promise<ArancelCalculoResponse> {
    const configuracion = await this.arancelCalculoRepository.findOne({
      where: {
        arancel_detalle_id: arancelDetalleId,
        _deleted_at: IsNull(),
      },
    });

    if (!configuracion) {
      throw new NotFoundException(
        'No existe configuración de cálculo para este detalle de arancel.',
      );
    }

    return configuracion;
  }
}
