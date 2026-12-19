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
  TieneConfiguracionResponse,
} from './interface/arancel-calculo-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { mapearRespuesta } from './util/map-response-arancel-calculo.util';
import {
  ArancelCalculoConfig,
  CalculoFactorSalarioMinimoConfig,
  CalculoPorcentajeIngresosConfig,
  CalculoProtocolizacionConfig,
  CalculoValorEntreFactoresConfig,
} from './types/arancel-calculo-config.type';
import {
  calcularFactorSalarioMinimo,
  calcularPorcentajeIngresos,
  calcularProtocolizacion,
  calcularValorEntreFactores,
} from './calculos';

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
      origen_calculo: dto.origen_calculo,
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

  async tieneConfiguracion(arancelDetalleId: string): Promise<{
    permite_calculo: boolean;
    tipo_calculo?: string;
    campo_input?: string;
    etiqueta_campo?: string;
    valor_referencia?: number;
  }> {
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        arancel_detalle_id: arancelDetalleId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!calculo) {
      return { permite_calculo: false };
    }

    const config = calculo.configuracion as ArancelCalculoConfig;

    let campoInput: string | undefined;
    let etiquetaCampo: string | undefined;
    let valorReferencia: number | undefined;

    switch (config.TIPO) {
      case 'PROTOCOLIZACION': {
        const c = config.calculo as CalculoProtocolizacionConfig;
        campoInput = c.campo_input ?? 'monto_contrato';
        etiquetaCampo = 'Monto del contrato';
        break;
      }
      case 'PORCENTAJE_INGRESOS': {
        const c = config.calculo as CalculoPorcentajeIngresosConfig;
        campoInput = c.campo_input ?? 'ingresos_estados_financieros';
        etiquetaCampo = 'Ingresos según Estados Financieros';
        break;
      }
      case 'VALOR_ENTRE_FACTORES': {
        const c = config.calculo as CalculoValorEntreFactoresConfig;
        campoInput = c.campo_input ?? 'valor_input_usuario';
        etiquetaCampo = 'Valor ingresado';
        break;
      }
      case 'FACTOR_SALARIO_MINIMO': {
        const c = config.calculo as CalculoFactorSalarioMinimoConfig;
        campoInput = undefined;
        etiquetaCampo = undefined;
        valorReferencia = c.salario_minimo;
        break;
      }
    }

    return {
      permite_calculo: true,
      tipo_calculo: config.TIPO,
      campo_input: campoInput,
      etiqueta_campo: etiquetaCampo,
      valor_referencia: valorReferencia,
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
  async calcularSwitch(
    arancelDetalleId: string,
    input: Record<string, unknown> = {},
  ): Promise<{ monto_a_pagar: number }> {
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

    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        arancel_detalle_id: arancelDetalle.id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
      order: { vigencia_desde: 'DESC' },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe una configuración de cálculo activa para este arancel',
      );
    }

    const config = calculo.configuracion as ArancelCalculoConfig;

    if (!config || config.version !== 1 || !config.TIPO || !config.calculo) {
      throw new BadRequestException('Configuración de cálculo inválida');
    }

    switch (config.TIPO) {
      case 'PROTOCOLIZACION':
        return calcularProtocolizacion(config, input);

      case 'PORCENTAJE_INGRESOS':
        return calcularPorcentajeIngresos(config, input);

      case 'FACTOR_SALARIO_MINIMO':
        return calcularFactorSalarioMinimo(config, input);

      case 'VALOR_ENTRE_FACTORES':
        return calcularValorEntreFactores(config, input);

      default:
        throw new BadRequestException(
          `Tipo de cálculo no soportado: ${String(config.TIPO)}`,
        );
    }
  }
}
