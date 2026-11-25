/**
 * Módulo: Catálogo - Gestión de Aranceles
 * Archivo: arancel-calculo-detalle.service.ts
 * Descripción:
 * Servicio encargado de gestionar los rangos y parámetros
 * de las configuraciones de cálculo de arancel.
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

import { ArancelCalculoDetalle } from './entities/arancel-calculo-detalle.entity';
import { ArancelCalculo } from '../arancel-calculo/entities/arancel-calculo.entity';

import { CreateArancelCalculoDetalleDto } from './dto/create-arancel-calculo-detalle.dto';
import { CreateVariosArancelCalculoDetalleDto } from './dto/create-varios-arancel-calculo-detalle.dto';
import { UpdateArancelCalculoDetalleDto } from './dto/update-arancel-calculo-detalle.dto';
import { QueryArancelCalculoDetalleDto } from './dto/query-arancel-calculo-detalle.dto';

import {
  ArancelCalculoDetalleResponse,
  ArancelCalculoDetalleMessageResponse,
} from './interface/arancel-calculo-detalle-response.interface';

import { mapearRespuestaDetalle } from './util/map-response-arancel-calculo-detalle.util';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

@Injectable()
export class ArancelCalculoDetalleService {
  private readonly logger = new Logger(ArancelCalculoDetalleService.name);

  constructor(
    @InjectRepository(ArancelCalculoDetalle)
    private readonly arancelCalculoDetalleRepository: Repository<ArancelCalculoDetalle>,

    @InjectRepository(ArancelCalculo)
    private readonly arancelCalculoRepository: Repository<ArancelCalculo>,
  ) {}

  /*
   * Registrar un nuevo detalle de configuración de cálculo.
   */
  async crear(
    dto: CreateArancelCalculoDetalleDto,
    idUsuario: string,
  ): Promise<ArancelCalculoDetalleMessageResponse> {
    await this.validarConfiguracion(dto.arancel_calculo_id);

    this.validarRango(dto.desde, dto.hasta);

    await this.validarOrden(
      this.arancelCalculoDetalleRepository,
      dto.arancel_calculo_id,
      dto.orden,
    );

    const detalle = this.arancelCalculoDetalleRepository.create({
      arancel_calculo_id: dto.arancel_calculo_id,
      desde: String(dto.desde),
      hasta: dto.hasta != null ? String(dto.hasta) : null,
      porcentaje_base: String(dto.porcentaje_base),
      monto_base: String(dto.monto_base),
      porcentaje_excedente: String(dto.porcentaje_excedente),
      orden: dto.orden,
      estado: 'ACTIVO',
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_update: null,
      _user_delete: null,
    });

    try {
      await this.arancelCalculoDetalleRepository.save(detalle);

      return {
        message: 'Detalle de cálculo registrado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El detalle de cálculo ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al crear detalle de cálculo. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo guardar el registro');
    }
  }

  /*
   * Registrar varios detalles de una configuración de cálculo.
   * La operación es transaccional.
   */
  async crearVarios(
    dto: CreateVariosArancelCalculoDetalleDto,
    idUsuario: string,
  ): Promise<ArancelCalculoDetalleMessageResponse> {
    try {
      await this.arancelCalculoDetalleRepository.manager.transaction(
        async (manager) => {
          const detalleRepository = manager.getRepository(
            ArancelCalculoDetalle,
          );

          const calculoRepository = manager.getRepository(ArancelCalculo);

          // Evitar órdenes repetidos dentro del mismo envío.
          const ordenesRegistradas = new Set<string>();

          for (const detalleDto of dto.detalles) {
            const calculo = await calculoRepository.findOne({
              where: {
                id: detalleDto.arancel_calculo_id,
                estado: 'ACTIVO',
                _deleted_at: IsNull(),
              },
            });

            if (!calculo) {
              throw new NotFoundException(
                `No existe una configuración de cálculo activa con el identificador ${detalleDto.arancel_calculo_id}`,
              );
            }

            this.validarRango(detalleDto.desde, detalleDto.hasta);

            if (detalleDto.orden !== undefined) {
              const claveOrden = `${detalleDto.arancel_calculo_id}:${detalleDto.orden}`;

              if (ordenesRegistradas.has(claveOrden)) {
                throw new ConflictException(
                  `El orden ${detalleDto.orden} está repetido dentro de los detalles enviados`,
                );
              }

              ordenesRegistradas.add(claveOrden);
            }

            await this.validarOrden(
              detalleRepository,
              detalleDto.arancel_calculo_id,
              detalleDto.orden,
            );
          }

          const registros = dto.detalles.map((detalleDto) =>
            detalleRepository.create({
              arancel_calculo_id: detalleDto.arancel_calculo_id,
              desde: String(detalleDto.desde),
              hasta: detalleDto.hasta != null ? String(detalleDto.hasta) : null,
              porcentaje_base: String(detalleDto.porcentaje_base),
              monto_base: String(detalleDto.monto_base),
              porcentaje_excedente: String(detalleDto.porcentaje_excedente),
              orden: detalleDto.orden,
              estado: 'ACTIVO',
              _created_at: new Date(),
              _updated_at: null,
              _deleted_at: null,
              _user_created: idUsuario,
              _user_update: null,
              _user_delete: null,
            }),
          );

          await detalleRepository.save(registros);
        },
      );

      return {
        message: 'Detalles de cálculo registrados correctamente',
      };
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Uno o más detalles de cálculo ya se encuentran registrados',
        );
      }

      this.logger.error(
        `Error al registrar varios detalles de cálculo. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron registrar los detalles de cálculo',
      );
    }
  }

  /*
   * Listar detalles de cálculo con paginación y filtros.
   */
  async listar(
    query: QueryArancelCalculoDetalleDto,
  ): Promise<PaginatedResponse<ArancelCalculoDetalleResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'orden',
      sortOrder = 'ASC',
      search,
      status,
      arancel_calculo_id,
    } = query;

    const camposOrdenamiento: Record<string, keyof ArancelCalculoDetalle> = {
      _created_at: '_created_at',
      desde: 'desde',
      hasta: 'hasta',
      porcentaje_base: 'porcentaje_base',
      monto_base: 'monto_base',
      porcentaje_excedente: 'porcentaje_excedente',
      orden: 'orden',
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

    const filtroBase: FindOptionsWhere<ArancelCalculoDetalle> = {
      _deleted_at: IsNull(),
    };

    if (estado) {
      filtroBase.estado = estado;
    }

    if (arancel_calculo_id) {
      filtroBase.arancel_calculo_id = arancel_calculo_id;
    }

    const where: FindOptionsWhere<ArancelCalculoDetalle>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      where.push({
        ...filtroBase,
        arancel_calculo: {
          nombre: busqueda,
        },
      });
    } else {
      where.push(filtroBase);
    }

    try {
      const [registros, total] =
        await this.arancelCalculoDetalleRepository.findAndCount({
          relations: {
            arancel_calculo: true,
            _user_created_relacion: true,
            _user_update_relacion: true,
            _user_delete_relacion: true,
          },
          where,
          order: {
            [campoOrdenamiento]: sortOrder === 'DESC' ? 'DESC' : 'ASC',
          },
          skip: (page - 1) * limit,
          take: limit,
        });

      const items = registros.map((registro) =>
        mapearRespuestaDetalle(registro),
      );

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
        `Error al listar detalles de cálculo. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /*
   * Buscar un detalle de cálculo por su identificador.
   */
  async buscarPorId(id: string): Promise<ArancelCalculoDetalleResponse> {
    const detalle = await this.arancelCalculoDetalleRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
      relations: {
        arancel_calculo: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de cálculo con ese identificador',
      );
    }

    return mapearRespuestaDetalle(detalle);
  }

  /*
   * Actualizar un detalle de configuración de cálculo.
   */
  async actualizar(
    id: string,
    dto: UpdateArancelCalculoDetalleDto,
    idUsuario: string,
  ): Promise<ArancelCalculoDetalleMessageResponse> {
    const detalle = await this.arancelCalculoDetalleRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de cálculo con ese identificador',
      );
    }

    if (detalle.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede actualizar un detalle de cálculo inactivo',
      );
    }

    // La configuración padre no se modifica desde este DTO.
    const desde = dto.desde ?? detalle.desde;

    const hasta = dto.hasta !== undefined ? dto.hasta : detalle.hasta;

    this.validarRango(desde, hasta);

    // Validar el orden únicamente cuando se envía.
    if (dto.orden !== undefined) {
      await this.validarOrden(
        this.arancelCalculoDetalleRepository,
        detalle.arancel_calculo_id,
        dto.orden,
        id,
      );
    }

    Object.assign(detalle, {
      desde: String(desde),
      hasta: hasta != null ? String(hasta) : null,
      ...(dto.porcentaje_base !== undefined && {
        porcentaje_base: String(dto.porcentaje_base),
      }),
      ...(dto.monto_base !== undefined && {
        monto_base: String(dto.monto_base),
      }),
      ...(dto.porcentaje_excedente !== undefined && {
        porcentaje_excedente: String(dto.porcentaje_excedente),
      }),
      ...(dto.orden !== undefined && {
        orden: dto.orden,
      }),
    });

    detalle._user_update = idUsuario;
    detalle._user_update_relacion = {
      id: idUsuario,
    } as Usuario;
    detalle._updated_at = new Date();

    try {
      await this.arancelCalculoDetalleRepository.save(detalle);

      return {
        message: 'Detalle de cálculo actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El detalle de cálculo ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al actualizar detalle de cálculo. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el registro',
      );
    }
  }

  /*
   * Cambiar estado de un detalle de cálculo.
   */
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelCalculoDetalleMessageResponse> {
    const detalle = await this.arancelCalculoDetalleRepository.findOne({
      where: {
        id,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un detalle de cálculo con ese identificador',
      );
    }

    const nuevoEstado = detalle.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    // Antes de reactivar, comprobar que la configuración padre esté activa.
    if (nuevoEstado === 'ACTIVO') {
      const calculo = await this.arancelCalculoRepository.findOne({
        where: {
          id: detalle.arancel_calculo_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      });

      if (!calculo) {
        throw new ConflictException(
          'No se puede activar el detalle porque su configuración de cálculo está inactiva',
        );
      }

      // Evitar reactivar un detalle con un orden que ya está ocupado.
      await this.validarOrden(
        this.arancelCalculoDetalleRepository,
        detalle.arancel_calculo_id,
        detalle.orden,
        id,
      );
    }

    detalle.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      detalle._user_delete = idUsuario;
      detalle._user_delete_relacion = {
        id: idUsuario,
      } as Usuario;
      detalle._deleted_at = new Date();
    } else {
      detalle._user_delete = null;
      detalle._user_delete_relacion = null;
      detalle._deleted_at = null;

      detalle._user_update = idUsuario;
      detalle._user_update_relacion = {
        id: idUsuario,
      } as Usuario;
      detalle._updated_at = new Date();
    }

    try {
      await this.arancelCalculoDetalleRepository.save(detalle);

      return {
        message: `Detalle de cálculo ${
          nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
        } correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado de detalle de cálculo. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del registro',
      );
    }
  }

  /*
   * Validar que la configuración de cálculo exista y esté activa.
   */
  private async validarConfiguracion(id: string): Promise<void> {
    const calculo = await this.arancelCalculoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!calculo) {
      throw new NotFoundException(
        'No existe una configuración de cálculo activa con ese identificador',
      );
    }
  }

  /*
   * Validar que no exista otro detalle con el mismo orden
   * dentro de la misma configuración.
   */
  private async validarOrden(
    repository: Repository<ArancelCalculoDetalle>,
    calculoId: string,
    orden?: number,
    excluirId?: string,
  ): Promise<void> {
    // Si no se envía orden, no se realiza esta validación.
    if (orden === undefined || orden === null) {
      return;
    }

    const query = repository
      .createQueryBuilder('detalle')
      .where('detalle.arancel_calculo_id = :calculoId', {
        calculoId,
      })
      .andWhere('detalle.orden = :orden', {
        orden,
      })
      .andWhere('detalle._deleted_at IS NULL');

    if (excluirId) {
      query.andWhere('detalle.id != :excluirId', {
        excluirId,
      });
    }

    const duplicado = await query.getOne();

    if (duplicado) {
      throw new ConflictException(
        'Ya existe otro detalle con ese número de orden para esta configuración de cálculo',
      );
    }
  }

  /*
   * Validar los límites del rango.
   */
  private validarRango(
    desde: string | number,
    hasta: string | number | null | undefined,
  ): void {
    const valorDesde = Number(desde);

    const valorHasta =
      hasta !== null && hasta !== undefined ? Number(hasta) : null;

    if (!Number.isFinite(valorDesde) || valorDesde < 0) {
      throw new BadRequestException(
        'El valor desde debe ser un número válido mayor o igual a cero',
      );
    }

    if (
      valorHasta !== null &&
      (!Number.isFinite(valorHasta) || valorHasta < valorDesde)
    ) {
      throw new BadRequestException(
        'El valor hasta debe ser mayor o igual al valor desde',
      );
    }
  }
}
