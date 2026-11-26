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
import { FindOptionsWhere, ILike, IsNull, Not, Repository } from 'typeorm';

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
  /*
   * Registrar un nuevo detalle de configuración de cálculo.
   * El orden se asigna automáticamente.
   */
  async crear(
    dto: CreateArancelCalculoDetalleDto,
    idUsuario: string,
  ): Promise<ArancelCalculoDetalleMessageResponse> {
    await this.validarConfiguracion(dto.arancel_calculo_id);

    this.validarRango(dto.desde, dto.hasta);

    try {
      return await this.arancelCalculoDetalleRepository.manager.transaction(
        async (manager) => {
          const repository = manager.getRepository(ArancelCalculoDetalle);

          const orden = await this.obtenerSiguienteOrden(
            repository,
            dto.arancel_calculo_id,
          );

          await this.validarRangoInfinito(
            repository,
            dto.arancel_calculo_id,
            dto.hasta,
          );

          const detalle = repository.create({
            arancel_calculo_id: dto.arancel_calculo_id,
            desde: String(dto.desde),
            hasta: dto.hasta != null ? String(dto.hasta) : null,
            porcentaje_base: String(dto.porcentaje_base),
            monto_base: String(dto.monto_base),
            porcentaje_excedente: String(dto.porcentaje_excedente),
            orden,
            estado: 'ACTIVO',
            _created_at: new Date(),
            _updated_at: null,
            _deleted_at: null,
            _user_created: idUsuario,
            _user_update: null,
            _user_delete: null,
          });

          await repository.save(detalle);

          return {
            message: `Detalle de cálculo registrado correctamente con orden ${orden}`,
          };
        },
      );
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

          // 1. Validar configuración de cálculo.
          const calculo = await calculoRepository.findOne({
            where: {
              id: dto.arancel_calculo_id,
              estado: 'ACTIVO',
              _deleted_at: IsNull(),
            },
          });

          if (!calculo) {
            throw new NotFoundException(
              'No existe una configuración de cálculo activa con ese identificador',
            );
          }

          // 2. Validar que existan detalles.
          if (!dto.detalles || dto.detalles.length === 0) {
            throw new BadRequestException(
              'Debe enviar al menos un detalle de cálculo',
            );
          }

          // 3. Validar rangos y detectar rangos infinitos repetidos.
          let existeRangoInfinito = false;

          for (const detalleDto of dto.detalles) {
            this.validarRango(detalleDto.desde, detalleDto.hasta);

            if (detalleDto.hasta == null) {
              if (existeRangoInfinito) {
                throw new ConflictException(
                  'No puede registrar más de un rango sin límite superior',
                );
              }

              existeRangoInfinito = true;
            }
          }

          // 4. Obtener siguiente orden.
          let siguienteOrden = await this.obtenerSiguienteOrden(
            detalleRepository,
            dto.arancel_calculo_id,
          );

          // 5. Validar rango infinito existente.
          if (existeRangoInfinito) {
            await this.validarRangoInfinito(
              detalleRepository,
              dto.arancel_calculo_id,
              null,
            );
          }

          // 6. Crear detalles con orden automático.
          const registros = dto.detalles.map((detalleDto) => {
            const detalle = detalleRepository.create({
              arancel_calculo_id: dto.arancel_calculo_id,
              desde: String(detalleDto.desde),
              hasta: detalleDto.hasta != null ? String(detalleDto.hasta) : null,
              porcentaje_base: String(detalleDto.porcentaje_base),
              monto_base: String(detalleDto.monto_base),
              porcentaje_excedente: String(detalleDto.porcentaje_excedente),
              orden: siguienteOrden++,
              estado: 'ACTIVO',
              _created_at: new Date(),
              _updated_at: null,
              _deleted_at: null,
              _user_created: idUsuario,
              _user_update: null,
              _user_delete: null,
            });

            return detalle;
          });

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

    // Mantener los límites actuales cuando no se envíen.
    const desde = dto.desde ?? detalle.desde;

    const hasta = dto.hasta !== undefined ? dto.hasta : detalle.hasta;

    // Validar los límites del rango.
    this.validarRango(desde, hasta);

    // Validar que no exista otro rango infinito.
    if (dto.hasta !== undefined) {
      await this.validarRangoInfinito(
        this.arancelCalculoDetalleRepository,
        detalle.arancel_calculo_id,
        dto.hasta,
        id,
      );
    }

    // Actualizar únicamente los parámetros permitidos.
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
    });

    // Mantener el orden asignado automáticamente.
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

      // Evitar reactivar un detalle con rango infinito si ya existe otro.
      await this.validarRangoInfinito(
        this.arancelCalculoDetalleRepository,
        detalle.arancel_calculo_id,
        detalle.hasta,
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

    const where: FindOptionsWhere<ArancelCalculoDetalle> = {
      arancel_calculo_id: calculoId,
      orden,
      _deleted_at: IsNull(),
    };

    if (excluirId) {
      where.id = Not(excluirId);
    }

    const duplicado = await repository.findOne({ where });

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

  /*
   * Validar que no exista otro rango sin límite superior activo
   * dentro de la misma configuración.
   */
  private async validarRangoInfinito(
    repository: Repository<ArancelCalculoDetalle>,
    calculoId: string,
    hasta: string | number | null | undefined,
    excluirId?: string,
  ): Promise<void> {
    if (hasta !== null && hasta !== undefined) {
      return;
    }

    const where: FindOptionsWhere<ArancelCalculoDetalle> = {
      arancel_calculo_id: calculoId,
      hasta: IsNull(),
      estado: 'ACTIVO',
      _deleted_at: IsNull(),
    };

    if (excluirId) {
      where.id = Not(excluirId);
    }

    const existente = await repository.findOne({ where });

    if (existente) {
      throw new ConflictException(
        'Ya existe un rango sin límite superior para esta configuración',
      );
    }
  }
  /*
   * Obtener automáticamente el siguiente orden disponible
   * dentro de una configuración de cálculo.
   */
  private async obtenerSiguienteOrden(
    repository: Repository<ArancelCalculoDetalle>,
    calculoId: string,
  ): Promise<number> {
    const ultimoDetalle = await repository.findOne({
      where: {
        arancel_calculo_id: calculoId,
        _deleted_at: IsNull(),
      },
      order: {
        orden: 'DESC',
      },
    });

    return ultimoDetalle ? ultimoDetalle.orden + 1 : 1;
  }

  /*
   * Listar todos los detalles asociados a una configuración de cálculo.
   * Los registros se ordenan según su orden de cálculo.
   */
  async listarPorConfiguracion(
    arancelCalculoId: string,
  ): Promise<ArancelCalculoDetalleResponse[]> {
    // 1. Verificar que exista la configuración de cálculo.
    const configuracion = await this.arancelCalculoRepository.findOne({
      where: {
        id: arancelCalculoId,
        _deleted_at: IsNull(),
      },
    });

    if (!configuracion) {
      throw new NotFoundException(
        'No existe una configuración de cálculo con ese identificador',
      );
    }

    // 2. Obtener los detalles asociados a la configuración.
    const detalles = await this.arancelCalculoDetalleRepository.find({
      where: {
        arancel_calculo_id: arancelCalculoId,
        _deleted_at: IsNull(),
        estado: 'ACTIVO',
      },
      relations: {
        arancel_calculo: true,
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
      order: {
        orden: 'ASC',
      },
    });

    // 3. Mapear la respuesta.
    return detalles.map((detalle) => mapearRespuestaDetalle(detalle));
  }
}
