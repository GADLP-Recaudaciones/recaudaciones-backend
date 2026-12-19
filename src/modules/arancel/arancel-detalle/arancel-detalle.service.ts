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
  EntityManager,
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  Repository,
} from 'typeorm';

import { ArancelDetalle } from './entities/arancel-detalle.entity';
import { ArancelGeneral } from '../arancel-general/entities/arancel-general.entity';
import { CreateArancelDetalleDto } from './dto/create-arancel-detalle.dto';
import { UpdateArancelDetalleDto } from './dto/update-arancel-detalle.dto';
import { QueryArancelDetalleDto } from './dto/query-arancel-detalle.dto';

import {
  ArancelDetalleResponse,
  ArancelDetalleMessageResponse,
  ArancelDetalleRelacionItem,
} from './interface/arancel-detalle-response.interface';

import { mapearRespuesta } from './util/map-response-arancel-detalle.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { ArancelDetalleRelacion } from './entities/arancel-detalle-relacion.entity';
import { CreateArancelDetalleRelacionDto } from './dto/create-arancel-detalle-relacion-dto';
import { ArancelDetalleRelacionesResponse } from './interface/arancel-detalle-relaciones.interface';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';

@Injectable()
export class ArancelDetalleService {
  private readonly logger = new Logger(ArancelDetalleService.name);

  constructor(
    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,

    @InjectRepository(ArancelDetalleRelacion)
    private readonly relacionRepository: Repository<ArancelDetalleRelacion>,

    @InjectRepository(IngresoTramite)
    private readonly ingresoRepository: Repository<IngresoTramite>,

    @InjectRepository(ArancelGeneral)
    private readonly arancelGeneralRepository: Repository<ArancelGeneral>,
  ) {}

  /** Compatibilidad para los procesos de trámites que consultan el detalle vigente. */
  async obtenerArancelDetalleActivo(id: string): Promise<ArancelDetalle> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel activo con ese identificador',
      );
    }

    return detalle;
  }

  /** Valida que el detalle pertenezca al tipo de arancel solicitado. */
  async validarArancelTipo(
    arancelDetalleId: string,
    tipoArancelId: string,
  ): Promise<void> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id: arancelDetalleId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
      relations: {
        arancel_general: {
          unidad_ejecutora: true,
        },
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel activo con ese identificador',
      );
    }

    if (
      detalle.arancel_general?.unidad_ejecutora?.tipo_arancel_id !==
      tipoArancelId
    ) {
      throw new ConflictException(
        'El arancel no corresponde al tipo seleccionado',
      );
    }
  }

  // ============================================================
  //  PREVIEW DEL NRO_ARANCEL
  // ============================================================

  /**
   * Devuelve una previsualización del próximo nro_arancel que se asignaría
   * al crear un detalle para el arancel general indicado.
   *
   * ⚠️ Es solo referencial: el valor real se calcula dentro de la
   * transacción de creación con bloqueo pesimista.
   */
  async previewNroArancel(
    arancelGeneralId: string,
  ): Promise<{ nro_arancel: string }> {
    const arancelGeneral = await this.arancelGeneralRepository.findOne({
      where: {
        id: arancelGeneralId,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!arancelGeneral) {
      throw new NotFoundException(
        'El arancel general no existe o está inactivo',
      );
    }

    const nro = await this.generarNroArancelDetalle(
      arancelGeneral,
      this.arancelDetalleRepository.manager,
    );

    return { nro_arancel: nro };
  }

  // ============================================================
  //  CREAR
  // ============================================================

  async crear(
    dto: CreateArancelDetalleDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    try {
      await this.arancelDetalleRepository.manager.transaction(
        async (manager) => {
          // Bloquear el arancel general para serializar la generación del nro
          const arancelGeneral = await manager
            .createQueryBuilder(ArancelGeneral, 'ag')
            .setLock('pessimistic_write')
            .where('ag.id = :id', { id: dto.arancel_general_id })
            .andWhere('ag.estado = :estado', { estado: 'ACTIVO' })
            .andWhere('ag._deleted_at IS NULL')
            .getOne();

          if (!arancelGeneral) {
            throw new NotFoundException(
              'El arancel general no existe o está inactivo',
            );
          }

          const nroArancel = await this.generarNroArancelDetalle(
            arancelGeneral,
            manager,
          );

          const detalle = manager.create(ArancelDetalle, {
            arancel_general_id: dto.arancel_general_id,
            nro_arancel: nroArancel,
            grupo: dto.grupo,
            descripcion: dto.descripcion,
            codigo_anterior: dto.codigo_anterior ?? null,
            estado: 'ACTIVO',

            _created_at: new Date(),
            _updated_at: null,
            _deleted_at: null,

            _user_created: idUsuario,
            _user_created_relacion: { id: idUsuario } as Usuario,
            _user_update: null,
            _user_update_relacion: null,
            _user_delete: null,
            _user_delete_relacion: null,
          });

          await manager.save(detalle);
        },
      );

      return {
        message: 'Arancel detalle registrado correctamente',
      };
    } catch (error: unknown) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El arancel detalle ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al crear arancel detalle. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo guardar el registro');
    }
  }

  // ============================================================
  //  LISTAR
  // ============================================================

  async listar(
    query: QueryArancelDetalleDto,
  ): Promise<PaginatedResponse<ArancelDetalleResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = '_created_at',
      sortOrder = 'DESC',
      search,
      status,
      grupo,
      arancel_general_id,
      tipo_relacion,
      padre_id,
      id,
    } = query;

    const camposOrdenamiento: Record<string, keyof ArancelDetalle> = {
      _created_at: '_created_at',
      nro_arancel: 'nro_arancel',
      descripcion: 'descripcion',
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

    const filtroBase: FindOptionsWhere<ArancelDetalle> = {};

    if (estado) {
      filtroBase.estado = estado;
    }

    if (arancel_general_id) {
      filtroBase.arancel_general_id = arancel_general_id;
    }

    if (grupo) {
      filtroBase.grupo = grupo;
    }

    if (id) {
      filtroBase.id = id;
    }

    if (padre_id || tipo_relacion) {
      filtroBase.padres = {
        ...(padre_id
          ? {
              padre: {
                id: padre_id,
              },
            }
          : {}),
        ...(tipo_relacion ? { tipo_relacion } : {}),
        estado: 'ACTIVO',
      };
    }

    const where: FindOptionsWhere<ArancelDetalle>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      where.push(
        {
          ...filtroBase,
          nro_arancel: busqueda,
        },
        {
          ...filtroBase,
          descripcion: busqueda,
        },
        {
          ...filtroBase,
          codigo_anterior: busqueda,
        },
        {
          ...filtroBase,
          arancel_general: {
            nombre: busqueda,
          },
        },
      );
    } else {
      where.push(filtroBase);
    }

    try {
      const [registros, total] =
        await this.arancelDetalleRepository.findAndCount({
          where,
          relations: {
            arancel_general: true,
            padres: {
              padre: true,
            },
            hijos: {
              hijo: true,
            },
            _user_created_relacion: true,
            _user_update_relacion: true,
            _user_delete_relacion: true,
          },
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
    } catch (error: unknown) {
      this.logger.error(
        `Error al listar aranceles detalle. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }
  // ============================================================
  //  BUSCAR POR ID
  // ============================================================

  async buscarPorId(id: string): Promise<ArancelDetalleResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
      relations: {
        arancel_general: true,
        padres: {
          padre: true,
        },
        hijos: {
          hijo: true,
        },
        _user_created_relacion: true,
        _user_update_relacion: true,
        _user_delete_relacion: true,
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    return mapearRespuesta(detalle);
  }

  // ============================================================
  //  ACTUALIZAR (codigo_anterior NUNCA se actualiza)
  // ============================================================

  async actualizar(
    id: string,
    dto: UpdateArancelDetalleDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: {
        id,
        _deleted_at: IsNull(),
      },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    if (detalle.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede actualizar un arancel detalle inactivo',
      );
    }

    // Valores finales (solo campos editables: grupo, descripcion)
    const arancelGeneralId =
      dto.arancel_general_id ?? detalle.arancel_general_id;

    const grupo = dto.grupo ?? detalle.grupo;

    const descripcion = dto.descripcion ?? detalle.descripcion;

    // Validar duplicado (mismo general + nro_arancel, pero diferente id)
    const duplicado = await this.arancelDetalleRepository.findOne({
      where: {
        arancel_general_id: arancelGeneralId,
        nro_arancel: detalle.nro_arancel,
        _deleted_at: IsNull(),
      },
    });

    if (duplicado && duplicado.id !== id) {
      throw new ConflictException(
        'Ya existe otro arancel con ese número para esta unidad ejecutora',
      );
    }

    // Aplicar solo campos editables.
    // ⚠️ nro_arancel y codigo_anterior NO se actualizan nunca.
    detalle.arancel_general_id = arancelGeneralId;
    detalle.grupo = grupo;
    detalle.descripcion = descripcion;

    detalle._user_update = idUsuario;
    detalle._user_update_relacion = {
      id: idUsuario,
    } as Usuario;

    detalle._updated_at = new Date();

    try {
      await this.arancelDetalleRepository.save(detalle);

      return {
        message: 'Arancel detalle actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El arancel detalle ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al actualizar arancel detalle. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el registro',
      );
    }
  }

  // ============================================================
  //  CAMBIAR ESTADO
  // ============================================================

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: { id },
    });

    if (!detalle) {
      throw new NotFoundException(
        'No existe un arancel detalle con ese identificador',
      );
    }

    const nuevoEstado = detalle.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    if (nuevoEstado === 'ACTIVO') {
      const duplicado = await this.arancelDetalleRepository
        .createQueryBuilder('detalle')
        .where('detalle.arancel_general_id = :arancelGeneralId', {
          arancelGeneralId: detalle.arancel_general_id,
        })
        .andWhere('detalle.nro_arancel = :nroArancel', {
          nroArancel: detalle.nro_arancel,
        })
        .andWhere('detalle.id != :id', { id })
        .getOne();

      if (duplicado) {
        throw new ConflictException(
          'No se puede activar el arancel porque ya existe otro registro con el mismo número para esta unidad ejecutora',
        );
      }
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
      await this.arancelDetalleRepository.save(detalle);

      return {
        message: `Arancel detalle ${
          nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
        } correctamente`,
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'No se puede activar el arancel porque ya existe otro registro con los mismos datos',
        );
      }

      this.logger.error(
        `Error al cambiar estado de arancel detalle. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del registro',
      );
    }
  }

  // ============================================================
  //  FIND BY ID (con relaciones + tarifas + requisitos)
  // ============================================================

  async findById(id: string): Promise<ArancelDetalleRelacionesResponse> {
    const detalle = await this.arancelDetalleRepository.findOne({
      where: { id },
      relations: {
        arancel_general: true,
        padres: {
          padre: {
            tarifas: true,
          },
        },
        hijos: {
          hijo: {
            tarifas: true,
          },
        },
        requisitos: { requisito: true },
        tarifas: true,
      },
      order: {
        requisitos: {
          orden: 'ASC',
        },
      },
    });

    if (!detalle) {
      throw new NotFoundException('No se encontró el detalle del arancel.');
    }

    return {
      id: detalle.id,
      nro_arancel: detalle.nro_arancel,
      grupo: detalle.grupo,
      descripcion: detalle.descripcion,
      codigo_anterior: detalle.codigo_anterior ?? null,
      estado: detalle.estado,
      _created_at: detalle._created_at,
      _updated_at: detalle._updated_at,
      _deleted_at: detalle._deleted_at,
      _user_created: detalle._user_created,
      _user_update: detalle._user_update,
      _user_delete: detalle._user_delete,

      padres: (detalle.padres ?? []).map((relacion) => ({
        id: relacion.id,
        tipo_relacion: relacion.tipo_relacion,
        estado: relacion.estado,
        detalle: {
          id: relacion.padre.id,
          nro_arancel: relacion.padre.nro_arancel,
          descripcion: relacion.padre.descripcion,
          grupo: relacion.padre.grupo,
          codigo_anterior: relacion.padre.codigo_anterior ?? null,
          estado: relacion.padre.estado,
          tarifas: (relacion.padre.tarifas ?? []).map((t) => ({
            id: t.id,
            vigente_desde: t.vigente_desde,
            vigente_hasta: t.vigente_hasta,
            monto: t.monto,
            tipo: t.tipo,
            descripcion: t.descripcion,
            tipo_moneda: t.tipo_moneda,
            estado: t.estado,
          })),
        },
      })),

      hijos: (detalle.hijos ?? []).map((relacion) => ({
        id: relacion.id,
        tipo_relacion: relacion.tipo_relacion,
        estado: relacion.estado,
        detalle: {
          id: relacion.hijo.id,
          nro_arancel: relacion.hijo.nro_arancel,
          descripcion: relacion.hijo.descripcion,
          grupo: relacion.hijo.grupo,
          codigo_anterior: relacion.hijo.codigo_anterior ?? null,
          estado: relacion.hijo.estado,
          tarifas: (relacion.hijo.tarifas ?? []).map((t) => ({
            id: t.id,
            vigente_desde: t.vigente_desde,
            vigente_hasta: t.vigente_hasta,
            monto: t.monto,
            tipo: t.tipo,
            descripcion: t.descripcion,
            tipo_moneda: t.tipo_moneda,
            estado: t.estado,
          })),
        },
      })),

      requisitos: (detalle.requisitos ?? [])
        .sort((a, b) => a.orden - b.orden)
        .map((item) => ({
          id: item.id,
          requisito_id: item.requisito_id,
          codigo: item.requisito.codigo,
          nombre: item.requisito.descripcion,
          descripcion: item.requisito.descripcion,
          orden: item.orden,
          estado: item.estado,
        })),

      tarifas: (detalle.tarifas ?? [])
        .sort(
          (a, b) =>
            new Date(b.vigente_desde).getTime() -
            new Date(a.vigente_desde).getTime(),
        )
        .map((t) => ({
          id: t.id,
          vigente_desde: t.vigente_desde,
          vigente_hasta: t.vigente_hasta,
          monto: t.monto,
          tipo: t.tipo,
          descripcion: t.descripcion,
          tipo_moneda: t.tipo_moneda,
          estado: t.estado,
        })),
    };
  }

  // ============================================================
  //  HIJOS POR PADRE
  // ============================================================

  async obtenerHijosPorPadre(
    padreId: string,
    tipoRelacion?: string | string[],
    tramiteId?: string,
  ): Promise<
    (ArancelDetalleRelacionItem & {
      relacion_id: string;
      disponible: boolean;
    })[]
  > {
    const padre = await this.arancelDetalleRepository.findOne({
      where: { id: padreId, estado: 'ACTIVO' },
    });

    if (!padre) {
      throw new NotFoundException(
        'No existe un arancel padre activo con ese identificador',
      );
    }

    const tipos = this.normalizarTiposRelacion(tipoRelacion);

    const where: FindOptionsWhere<ArancelDetalleRelacion> = {
      padre_id: padreId,
      ...(tipos.length > 0 ? { tipo_relacion: In(tipos) } : {}),
      hijo: {},
    };

    const relaciones = await this.relacionRepository.find({
      where,
      relations: { hijo: { tarifas: true } },
      order: { hijo: { nro_arancel: 'ASC' } },
    });

    let arancelesUtilizados = new Set<string>();

    if (tramiteId) {
      const ingresos = await this.ingresoRepository.find({
        where: {
          tramite_id: tramiteId,
        },
        select: {
          arancel_detalle_id: true,
        },
      });

      arancelesUtilizados = new Set(
        ingresos
          .map((ingreso) => ingreso.arancel_detalle_id)
          .filter((id): id is string => Boolean(id)),
      );
    }

    return relaciones.map((relacion) => {
      const hijo = relacion.hijo;

      return {
        relacion_id: relacion.id,
        id: hijo.id,
        arancel_detalle_id: hijo.id,
        nro_arancel: hijo.nro_arancel,
        descripcion: hijo.descripcion,
        grupo: hijo.grupo,
        codigo_anterior: hijo.codigo_anterior ?? null,
        tipo_relacion: relacion.tipo_relacion,
        estado: hijo.estado,

        disponible: !arancelesUtilizados.has(hijo.id),

        tarifas: hijo.tarifas
          .filter((t) => t.estado === 'ACTIVO')
          .map((t) => ({
            id: t.id,
            monto: t.monto,
            vigente_desde: t.vigente_desde,
            vigente_hasta: t.vigente_hasta,
            tipo: t.tipo,
            descripcion: t.descripcion,
            tipo_moneda: t.tipo_moneda,
            estado: t.estado,
          })),
      };
    });
  }

  // ============================================================
  //  RELACIONES (crear / actualizar / estado)
  // ============================================================

  async crearRelacion(
    dto: CreateArancelDetalleRelacionDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    if (dto.padre_id === dto.hijo_id) {
      throw new BadRequestException(
        'Un arancel no puede relacionarse consigo mismo',
      );
    }

    const [padre, hijo] = await Promise.all([
      this.arancelDetalleRepository.findOne({
        where: {
          id: dto.padre_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      }),
      this.arancelDetalleRepository.findOne({
        where: {
          id: dto.hijo_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      }),
    ]);

    if (!padre) {
      throw new NotFoundException(
        'No existe un arancel padre activo con ese identificador',
      );
    }

    if (!hijo) {
      throw new NotFoundException(
        'No existe un arancel hijo activo con ese identificador',
      );
    }

    await this.validarRelacionCircular(dto.padre_id, dto.hijo_id);

    const existe = await this.relacionRepository.findOne({
      where: {
        padre_id: dto.padre_id,
        hijo_id: dto.hijo_id,
      },
    });

    if (existe) {
      throw new ConflictException(
        'La relación entre estos aranceles ya se encuentra registrada',
      );
    }

    const relacion = this.relacionRepository.create({
      padre_id: dto.padre_id,
      hijo_id: dto.hijo_id,
      tipo_relacion: dto.tipo_relacion,
      estado: 'ACTIVO',
      _created_at: new Date(),
      _updated_at: null,
      _deleted_at: null,
      _user_created: idUsuario,
      _user_update: null,
      _user_delete: null,
    });

    try {
      await this.relacionRepository.save(relacion);

      return {
        message: 'Relación entre aranceles registrada correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'La relación entre estos aranceles ya se encuentra registrada',
        );
      }

      this.logger.error(
        `Error al crear relación de aranceles. Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo registrar la relación entre aranceles',
      );
    }
  }

  private async validarRelacionCircular(
    padreId: string,
    hijoId: string,
    excluirRelacionId?: string,
  ): Promise<void> {
    const visitados = new Set<string>([hijoId]);

    let frontera = [hijoId];

    while (frontera.length > 0) {
      const relacionesQuery = this.relacionRepository
        .createQueryBuilder('relacion')
        .select(['relacion.hijo_id'])
        .where('relacion.padre_id IN (:...padres)', {
          padres: frontera,
        })
        .andWhere('relacion.estado = :estado', {
          estado: 'ACTIVO',
        })
        .andWhere('relacion._deleted_at IS NULL');

      if (excluirRelacionId) {
        relacionesQuery.andWhere('relacion.id != :excluirRelacionId', {
          excluirRelacionId,
        });
      }

      const relaciones = await relacionesQuery.getMany();

      const nuevosHijos: string[] = [];

      for (const relacion of relaciones) {
        if (relacion.hijo_id === padreId) {
          throw new BadRequestException(
            'La relación generaría una dependencia circular',
          );
        }

        if (!visitados.has(relacion.hijo_id)) {
          visitados.add(relacion.hijo_id);
          nuevosHijos.push(relacion.hijo_id);
        }
      }

      frontera = nuevosHijos;
    }
  }

  async actualizarRelacion(
    id: string,
    dto: CreateArancelDetalleRelacionDto,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const relacion = await this.relacionRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });

    if (!relacion) {
      throw new NotFoundException(
        'No existe una relación activa con ese identificador',
      );
    }

    if (dto.padre_id === dto.hijo_id) {
      throw new BadRequestException(
        'Un arancel no puede relacionarse consigo mismo',
      );
    }

    const [padre, hijo] = await Promise.all([
      this.arancelDetalleRepository.findOne({
        where: {
          id: dto.padre_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      }),
      this.arancelDetalleRepository.findOne({
        where: {
          id: dto.hijo_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
      }),
    ]);

    if (!padre) {
      throw new NotFoundException(
        'No existe un arancel padre activo con ese identificador',
      );
    }

    if (!hijo) {
      throw new NotFoundException(
        'No existe un arancel hijo activo con ese identificador',
      );
    }

    const duplicado = await this.relacionRepository
      .createQueryBuilder('relacion')
      .where('relacion.padre_id = :padreId', {
        padreId: dto.padre_id,
      })
      .andWhere('relacion.hijo_id = :hijoId', {
        hijoId: dto.hijo_id,
      })
      .andWhere('relacion.id != :id', { id })
      .getOne();

    if (duplicado) {
      throw new ConflictException(
        'La relación entre estos aranceles ya se encuentra registrada',
      );
    }

    await this.validarRelacionCircular(dto.padre_id, dto.hijo_id, id);

    Object.assign(relacion, {
      padre_id: dto.padre_id,
      hijo_id: dto.hijo_id,
      tipo_relacion: dto.tipo_relacion,
      _user_update: idUsuario,
      _updated_at: new Date(),
    });

    try {
      await this.relacionRepository.save(relacion);

      return {
        message: 'Relación entre aranceles actualizada correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'La relación entre estos aranceles ya se encuentra registrada',
        );
      }

      this.logger.error(
        `Error al actualizar relación de aranceles. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar la relación entre aranceles',
      );
    }
  }

  async cambiarEstadoRelacion(
    id: string,
    idUsuario: string,
  ): Promise<ArancelDetalleMessageResponse> {
    const relacion = await this.relacionRepository.findOne({
      where: { id },
    });

    if (!relacion) {
      throw new NotFoundException(
        'No existe una relación con ese identificador',
      );
    }

    const nuevoEstado = relacion.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    if (nuevoEstado === 'ACTIVO') {
      const [padre, hijo] = await Promise.all([
        this.arancelDetalleRepository.findOne({
          where: {
            id: relacion.padre_id,
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
          },
        }),
        this.arancelDetalleRepository.findOne({
          where: {
            id: relacion.hijo_id,
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
          },
        }),
      ]);

      if (!padre) {
        throw new ConflictException(
          'No se puede activar la relación porque el arancel padre está inactivo',
        );
      }

      if (!hijo) {
        throw new ConflictException(
          'No se puede activar la relación porque el arancel hijo está inactivo',
        );
      }

      const duplicado = await this.relacionRepository
        .createQueryBuilder('relacion')
        .where('relacion.padre_id = :padreId', {
          padreId: relacion.padre_id,
        })
        .andWhere('relacion.hijo_id = :hijoId', {
          hijoId: relacion.hijo_id,
        })
        .andWhere('relacion.id != :id', { id })
        .getOne();

      if (duplicado) {
        throw new ConflictException(
          'No se puede activar la relación porque ya existe otra relación entre estos aranceles',
        );
      }

      await this.validarRelacionCircular(
        relacion.padre_id,
        relacion.hijo_id,
        id,
      );
    }

    relacion.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      relacion._user_delete = idUsuario;
      relacion._deleted_at = new Date();
    } else {
      relacion._user_delete = null;
      relacion._deleted_at = null;

      relacion._user_update = idUsuario;
      relacion._updated_at = new Date();
    }

    try {
      await this.relacionRepository.save(relacion);

      return {
        message: `Relación entre aranceles ${
          nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
        } correctamente`,
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'No se pudo activar la relación porque ya existe una relación registrada',
        );
      }

      this.logger.error(
        `Error al cambiar estado de relación. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado de la relación',
      );
    }
  }

  async obtenerPadresPorHijo(
    hijoId: string,
    tipoRelacion?: string,
  ): Promise<ArancelDetalleRelacionItem[]> {
    const hijo = await this.arancelDetalleRepository.findOne({
      where: { id: hijoId },
    });

    if (!hijo) {
      throw new NotFoundException(
        'No existe un arancel hijo activo con ese identificador',
      );
    }

    const where: FindOptionsWhere<ArancelDetalleRelacion> = {
      hijo_id: hijoId,
      ...(tipoRelacion ? { tipo_relacion: tipoRelacion } : {}),
      padre: {},
    };

    const relaciones = await this.relacionRepository.find({
      where,
      relations: {
        padre: true,
      },
    });

    return relaciones.map((relacion) => ({
      id: relacion.padre.id,
      nro_arancel: relacion.padre.nro_arancel,
      descripcion: relacion.padre.descripcion,
      grupo: relacion.padre.grupo,
      codigo_anterior: relacion.padre.codigo_anterior ?? null,
      tipo_relacion: relacion.tipo_relacion,
      estado: relacion.estado,
    }));
  }

  private normalizarTiposRelacion(input?: string | string[]): string[] {
    if (!input) return [];

    const partes = (Array.isArray(input) ? input : [input])
      .flatMap((p) => p.split(','))
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    return partes.map((p) => p.toUpperCase());
  }

  private fechaLocal(): string {
    const partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const parte = (tipo: string) =>
      partes.find((item) => item.type === tipo)?.value ?? '';
    return `${parte('year')}-${parte('month')}-${parte('day')}`;
  }

  async listarConceptosValoresVigentes(busqueda?: string) {
    const hoy = this.fechaLocal();

    const filtro = busqueda?.trim();

    const condiciones = filtro
      ? [
          {
            grupo: 'VALORES',
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
            nro_arancel: ILike(`%${filtro}%`),
          },
          {
            grupo: 'VALORES',
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
            descripcion: ILike(`%${filtro}%`),
          },
          {
            grupo: 'VALORES',
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
            arancel_general: {
              descripcion: ILike(`%${filtro}%`),
            },
          },
        ]
      : {
          grupo: 'VALORES',
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        };

    const detalles = await this.arancelDetalleRepository.find({
      where: condiciones,
      relations: {
        arancel_general: true,
        tarifas: true,
      },
      order: {
        nro_arancel: 'ASC',
      },
    });

    return {
      detalles: detalles
        .map((detalle) => {
          const tarifa = (detalle.tarifas ?? [])
            .filter(
              (item) =>
                item.estado === 'ACTIVO' &&
                item._deleted_at === null &&
                item.vigente_desde <= hoy &&
                (item.vigente_hasta === null || item.vigente_hasta >= hoy),
            )
            .sort(
              (a, b) =>
                new Date(b.vigente_desde).getTime() -
                new Date(a.vigente_desde).getTime(),
            )[0];

          if (!tarifa) return null;

          return {
            arancel_detalle_id: detalle.id,
            nro_arancel: detalle.nro_arancel,
            descripcion: detalle.descripcion,
            arancel_general: detalle.arancel_general?.descripcion ?? '',
            monto: tarifa.monto,
            tarifa: {
              id: tarifa.id,
              vigente_desde: tarifa.vigente_desde,
              vigente_hasta: tarifa.vigente_hasta,
              monto: tarifa.monto,
              tipo: tarifa.tipo,
              descripcion: tarifa.descripcion,
              tipo_moneda: tarifa.tipo_moneda,
              estado: tarifa.estado,
            },
          };
        })
        .filter((detalle) => detalle !== null),
    };
  }

  // ============================================================
  //  GENERAR NRO_ARANCEL
  // ============================================================

  /**
   * Genera el nro_arancel del detalle con el formato:
   *   {codigo_arancel_general}-{N:5 dígitos}
   * Ejemplo: NG-1-00001
   *
   * El consecutivo N es por arancel general. Se consideran TODOS los
   * registros (incluidos inactivos y eliminados lógicamente) para no
   * reutilizar números ya emitidos.
   *
   * El consecutivo se extrae de lo que está después del ÚLTIMO guion,
   * de modo que funciona aunque el código del arancel general
   * contenga guiones (ej. "NG-1-00010" → 10).
   */
  private async generarNroArancelDetalle(
    arancelGeneral: ArancelGeneral,
    manager: EntityManager,
  ): Promise<string> {
    const prefijo = arancelGeneral.codigo;

    // Escapar caracteres especiales de LIKE (% y _) en el prefijo
    const prefijoEscapado = prefijo.replace(/[%_\\]/g, '\\$&');

    const resultado = await manager
      .createQueryBuilder(ArancelDetalle, 'detalle')
      .select(
        `MAX(CAST(REGEXP_REPLACE(detalle.nro_arancel, '^.*-', '') AS INTEGER))`,
        'max',
      )
      .where('detalle.arancel_general_id = :id', {
        id: arancelGeneral.id,
      })
      .andWhere(`detalle.nro_arancel LIKE :prefijo ESCAPE '\\'`, {
        prefijo: `${prefijoEscapado}-%`,
      })
      .getRawOne<{ max: string | null }>();

    const maxConsecutivo = resultado?.max ? Number(resultado.max) : 0;

    const siguiente = maxConsecutivo + 1;

    return `${prefijo}-${String(siguiente).padStart(5, '0')}`;
  }
}
