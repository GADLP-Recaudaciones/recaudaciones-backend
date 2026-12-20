import { impedirEdicionSiPagado } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  FindOptionsWhere,
  ILike,
  In,
  IsNull,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { Tramite } from './entities/tramite.entity';
import { CreateTramiteDto } from './dto/create-tramite.dto';
import { UpdateTramiteDto } from './dto/update-tramite.dto';
import { QueryTramiteDto } from './dto/query-tramite.dto';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { TramiteResponse } from './interface/tramite-response.interface';
import { mapearRespuesta } from './util/map-response-tramite.util';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { ArancelDetalle } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle.entity';
import { ArancelRequisito } from 'src/modules/arancel/arancel-requisito/entities/arancel-requisito.entity';
import { RequisitoEntregado } from 'src/modules/tramite-vut/requisito-entregado/entities/requisito-entregado.entity';
import { TramiteAdjunto } from 'src/modules/tramite-vut/tramite-vut-adjuntos/entities/tramite-vut-adjunto.entity';
import { EstadoProgresoTramite } from './dto/actualizar-progreso-tramite.dto';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { ArancelDetalleRelacion } from 'src/modules/arancel/arancel-detalle/entities/arancel-detalle-relacion.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { LiquidacionDetalle } from 'src/modules/tramite-vut/liquidicacion-detalle/entities/liquidicacion-detalle.entity';
import { UsuarioRol } from 'src/modules/seguridad/usuario-rol/entities/usuario-rol.entity';
import {
  AtencionVutResumen,
  AtencionesVutResponse,
} from './interface/tramite-response.interface';
import { TramitePersona } from '../tramite-persona/entities/tramite-persona.entity';
import { ActualizarTramiteCompletoDto } from './dto/actualizar-tramite-completo.dto';
import { TipoTramite } from '../tipo-tramite/entities/tipo-tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';

@Injectable()
export class TramiteService {
  constructor(
    @InjectRepository(Tramite) private readonly repository: Repository<Tramite>,
    @InjectRepository(ArancelDetalle)
    private readonly arancelDetalleRepository: Repository<ArancelDetalle>,
    @InjectRepository(IngresoTramite)
    private readonly ingresoRepository: Repository<IngresoTramite>,
    @InjectRepository(RequisitoEntregado)
    private readonly requisitoEntregadoRepository: Repository<RequisitoEntregado>,
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,
    private readonly dataSource: DataSource,
    @InjectRepository(UsuarioRol)
    private readonly usuarioRolRepository: Repository<UsuarioRol>,
    @InjectRepository(TramitePersona)
    private readonly tramitePersonaRepository: Repository<TramitePersona>,
  ) {}

  async crear(
    dto: CreateTramiteDto,
    usuarioId: string,
  ): Promise<TramiteResponse> {
    const arancel = await this.arancelDetalleRepository.findOne({
      where: { id: dto.arancel_detalle_id, estado: 'ACTIVO' },
    });
    if (!arancel)
      throw new BadRequestException(
        'El servicio seleccionado no existe o está inactivo.',
      );

    // ✅ Se excluyen del payload los campos del DTO que NO son columnas
    // de Tramite. El titular y los representantes se persisten vía
    // TramitePersona (crearPersonaTramite) en la capa de acción.
    const { ...datosTramite } = dto;

    const gestion = new Date().getFullYear();
    const registro = await this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
        73521,
        gestion,
      ]);
      const repo = manager.getRepository(Tramite);
      const ingresoRepo = manager.getRepository(IngresoTramite);
      const requisitoRepo = manager.getRepository(RequisitoEntregado);
      const reglasRepo = manager.getRepository(ArancelRequisito);
      const reglasRequisito = await reglasRepo.find({
        where: {
          arancel_detalle_id: dto.arancel_detalle_id,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
        order: { orden: 'ASC' },
      });
      if (reglasRequisito.length === 0) {
        throw new BadRequestException(
          'El arancel detalle seleccionado no tiene requisitos configurados. Configure al menos un requisito antes de iniciar la atención.',
        );
      }
      const total = await repo.count({ where: { gestion } });
      const nroTramite = `${gestion}-${String(total + 1).padStart(6, '0')}`;
      const nuevo = repo.create({
        // ✅ Solo columnas reales de Tramite
        ...datosTramite,
        gestion,
        nro_tramite: nroTramite,
        fecha_ingreso:
          dto.fecha_ingreso ?? new Date().toISOString().slice(0, 10),
        estado_tramite: dto.estado_tramite ?? 'REGISTRADO',
        estado: 'ACTIVO',
        observaciones: dto.observaciones ?? null,
        user_created: usuarioId,
      });
      const tramite = await repo.save(nuevo);
      const ingreso = ingresoRepo.create({
        tramite_id: tramite.id,
        arancel_detalle_id: dto.arancel_detalle_id,
        fecha: dto.fecha_ingreso ?? new Date().toISOString().slice(0, 10),
        observacion: dto.observaciones ?? null,
        estado: 'ACTIVO',
        user_created: usuarioId,
      });
      const ingresoGuardado = await ingresoRepo.save(ingreso);
      await requisitoRepo.save(
        reglasRequisito.map((regla) =>
          requisitoRepo.create({
            ingreso_tramite_id: ingresoGuardado.id,
            arancel_requisito_id: regla.id,
            estado_revision: 'PENDIENTE',
            observacion: null,
            estado: 'ACTIVO',
            user_created: usuarioId,
          }),
        ),
      );
      return { tramiteId: tramite.id, ingresoId: ingresoGuardado.id };
    });
    return {
      ...(await this.buscarPorId(registro.tramiteId)),
      ingreso_tramite_id: registro.ingresoId,
    };
  }

  async listar(
    query: QueryTramiteDto,
  ): Promise<PaginatedResponse<TramiteResponse>> {
    return this.listarDesdeEsquema(query, false);
  }

  async listarVut(
    query: QueryTramiteDto,
    usuarioId: string,
  ): Promise<PaginatedResponse<TramiteResponse>> {
    if (!usuarioId) {
      throw new BadRequestException(
        'No se pudo identificar al usuario autenticado.',
      );
    }

    const administrador = await this.esAdministrador(usuarioId);

    return this.listarDesdeEsquema(
      query,
      true,
      administrador ? undefined : usuarioId,
      administrador ? query.usuario_id : undefined,
    );
  }

  private async listarDesdeEsquema(
    query: QueryTramiteDto,
    soloVut: boolean,
    usuarioId?: string,
    usuarioFiltro?: string,
  ): Promise<PaginatedResponse<TramiteResponse>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const orden: 'ASC' | 'DESC' =
      query.sortOrder?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const camposOrdenables = [
      'fecha_ingreso',
      'nro_tramite',
      'gestion',
      'estado',
      'estado_tramite',
    ];

    const sortBy =
      query.sortBy && camposOrdenables.includes(query.sortBy)
        ? query.sortBy
        : 'fecha_ingreso';

    let tramiteIdsVut: string[] | undefined;
    const ingresoPorTramite = new Map<string, string>();

    // ==========================================
    // 1. IDENTIFICAR TRÁMITES VUT
    // ==========================================

    if (soloVut) {
      const ingresoRepo = this.ingresoRepository;

      const ingresos = await ingresoRepo.find({
        where: {
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        select: {
          id: true,
          tramite_id: true,
          user_created: true,
        },
        order: {
          created_at: 'DESC',
        },
      });

      const idsVut = new Set<string>();
      const idsUsuario = new Set<string>();

      for (const ingreso of ingresos) {
        idsVut.add(ingreso.tramite_id);

        if (
          (usuarioId && ingreso.user_created === usuarioId) ||
          (usuarioFiltro && ingreso.user_created === usuarioFiltro)
        ) {
          idsUsuario.add(ingreso.tramite_id);
        }

        if (!ingresoPorTramite.has(ingreso.tramite_id)) {
          ingresoPorTramite.set(ingreso.tramite_id, ingreso.id);
        }
      }

      if (usuarioId) {
        const tramitesCreados = await this.repository.find({
          where: {
            user_created: usuarioId,
            id: In([...idsVut]),
            deleted_at: IsNull(),
          },
          select: {
            id: true,
          },
        });

        tramitesCreados.forEach((tramite) => idsUsuario.add(tramite.id));
      }

      if (usuarioFiltro) {
        const tramitesCreados = await this.repository.find({
          where: {
            user_created: usuarioFiltro,
            id: In([...idsVut]),
            deleted_at: IsNull(),
          },
          select: {
            id: true,
          },
        });

        tramitesCreados.forEach((tramite) => idsUsuario.add(tramite.id));
      }

      tramiteIdsVut =
        usuarioId || usuarioFiltro ? [...idsUsuario] : [...idsVut];

      if (!tramiteIdsVut.length) {
        return {
          items: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        };
      }
    }

    // ==========================================
    // 2. CONSTRUIR FILTROS ORM
    // ==========================================

    const condiciones: FindOptionsWhere<Tramite> = {
      deleted_at: IsNull(),
      ...(soloVut ? { id: In(tramiteIdsVut!) } : {}),
      ...(query.tipo_tramite_id
        ? { tipo_tramite_id: query.tipo_tramite_id }
        : {}),
      ...(query.estado_tramite ? { estado_tramite: query.estado_tramite } : {}),
      ...(query.status && query.status !== 'TODOS'
        ? { estado: query.status }
        : {}),
      ...(query.startDate
        ? { fecha_ingreso: MoreThanOrEqual(query.startDate) }
        : {}),
      ...(query.grupo ? { tipo_tramite: { grupo: query.grupo } } : {}),
    };

    const where: FindOptionsWhere<Tramite>[] = [];

    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;

      where.push(
        {
          ...condiciones,
          nro_tramite: ILike(term),
        },
        {
          ...condiciones,
          personas: {
            titular: true,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
            persona_natural: {
              nombres: ILike(term),
            },
          },
        },
        {
          ...condiciones,
          personas: {
            titular: true,
            estado: 'ACTIVO',
            persona_natural: {
              numero_documento: ILike(term),
            },
          },
        },
        {
          ...condiciones,
          personas: {
            titular: true,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
            persona_juridica: {
              razon_social: ILike(term),
            },
          },
        },
        {
          ...condiciones,
          personas: {
            titular: true,
            estado: 'ACTIVO',
            persona_juridica: {
              nit: ILike(term),
            },
          },
        },
      );
    } else {
      where.push(condiciones);
    }

    // ==========================================
    // 4. CONSULTAR TRÁMITES CON FULL ORM
    // ==========================================

    const [rows, total] = await this.repository.findAndCount({
      where,
      relations: {
        tipo_tramite: true,
        personas: {
          persona_natural: true,
          persona_juridica: true,
        },
      },
      order: {
        [sortBy]: orden,
        created_at: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    // ==========================================
    // 5. RESPUESTA
    // ==========================================

    const items = rows.map((tramite) => ({
      ...mapearRespuesta(tramite),
      ...(soloVut
        ? {
            ingreso_tramite_id: ingresoPorTramite.get(tramite.id),
          }
        : {}),
    }));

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
  }

  async buscarPorId(id: string): Promise<TramiteResponse> {
    const tramite = await this.repository.findOne({
      where: { id },
      // ✅ Tramite ya no tiene persona_natural/persona_juridica.
      // El titular se resuelve desde la relación `personas`
      // (tramite_persona), que es de donde mapearRespuesta lo lee.
      relations: {
        tipo_tramite: true,
        personas: {
          persona_natural: true,
          persona_juridica: true,
        },
      },
    });
    if (!tramite || tramite.deleted_at)
      throw new NotFoundException('Trámite no encontrado.');
    return mapearRespuesta(tramite);
  }

  async obtenerAtencionVut(id: string, ingresoId?: string) {
    const tramite = await this.buscarPorId(id);
    const ingresoInicial = await this.ingresoRepository.findOne({
      where: { tramite_id: id, estado: 'ACTIVO', deleted_at: IsNull() },
      order: { created_at: 'ASC' },
    });
    const ingreso = await this.ingresoRepository.findOne({
      where: {
        tramite_id: id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
        ...(ingresoId ? { id: ingresoId } : {}),
      },
      relations: {
        arancel_detalle: {
          arancel_general: true,
          tarifas: true,
        },
      },
      order: { created_at: 'DESC' },
    });
    if (!ingreso || ingreso.deleted_at) {
      throw new NotFoundException(
        'No se encontró el ingreso VUT del expediente.',
      );
    }
    const fechaActual = new Date().toISOString().slice(0, 10);

    const tarifaVigente =
      ingreso.arancel_detalle.tarifas
        ?.filter(
          (tarifa) =>
            tarifa.estado === 'ACTIVO' &&
            !tarifa._deleted_at &&
            tarifa.vigente_desde <= fechaActual &&
            (!tarifa.vigente_hasta || tarifa.vigente_hasta >= fechaActual),
        )
        .sort((a, b) => b.vigente_desde.localeCompare(a.vigente_desde))[0] ??
      null;
    if (!ingreso || ingreso.deleted_at)
      throw new NotFoundException(
        'No se encontró el ingreso VUT del expediente.',
      );
    const requisitos = await this.requisitoEntregadoRepository.find({
      where: { ingreso_tramite_id: ingreso.id, estado: 'ACTIVO' },
      relations: { arancel_requisito: { requisito: true }, adjuntos: true },
      order: { created_at: 'ASC' },
    });
    const personas = await this.tramitePersonaRepository.find({
      where: { tramite_id: id, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: { persona_natural: true, persona_juridica: true },
      order: { created_at: 'ASC' },
    });

    const titular = personas.find((p) => p.titular);
    const representantes = personas.filter((p) => !p.titular);
    return {
      tramite,
      ingreso_tramite_id: ingreso.id,
      servicio_origen_id:
        ingresoInicial?.arancel_detalle_id ?? ingreso.arancel_detalle_id,
      titular: titular
        ? {
            tramite_persona_id: titular.id,
            persona_natural_id: titular.persona_natural_id,
            persona_juridica_id: titular.persona_juridica_id,
            nombre: titular.persona_natural
              ? [
                  titular.persona_natural.nombres,
                  titular.persona_natural.apellido_paterno,
                  titular.persona_natural.apellido_materno,
                ]
                  .filter(Boolean)
                  .join(' ')
              : (titular.persona_juridica?.razon_social ?? ''),
            documento: titular.persona_natural
              ? `${titular.persona_natural.tipo_documento} ${titular.persona_natural.numero_documento}`
              : `NIT ${titular.persona_juridica?.nit}`,
          }
        : null,
      representantes: representantes.map((p) => ({
        tramite_persona_id: p.id,
        persona_natural_id: p.persona_natural_id,
        nombre: p.persona_natural?.nombres,
        documento: p.persona_natural?.numero_documento,
      })),
      servicio: {
        id: ingreso.arancel_detalle.id,
        nro_arancel: ingreso.arancel_detalle.nro_arancel,
        descripcion: ingreso.arancel_detalle.descripcion,
        tarifa: tarifaVigente,
        arancel_general:
          ingreso.arancel_detalle.arancel_general?.descripcion ?? null,
      },
      requisitos: requisitos
        .filter(
          (item) =>
            item.arancel_requisito?.requisito &&
            !item.arancel_requisito.requisito.deletedAt,
        )
        .map((item) => ({
          id: item.id,
          arancel_requisito_id: item.arancel_requisito_id,
          codigo: item.arancel_requisito.requisito.codigo,
          nombre: item.arancel_requisito.requisito.nombre,
          descripcion: item.arancel_requisito.requisito.descripcion,
          orden: item.arancel_requisito.orden,
          estado_revision: item.estado_revision,
          observacion: item.observacion,
          adjuntos: (item.adjuntos ?? [])
            .filter(
              (adjunto: TramiteAdjunto) =>
                adjunto.estado === 'ACTIVO' && !adjunto.deleted_at,
            )
            .map((adjunto: TramiteAdjunto) => ({
              id: adjunto.id,
              requisito_entregado_id: adjunto.requisito_entregado_id,
              nombre_origen: adjunto.nombre_origen,
              nombre_archivo: adjunto.nombre_archivo,
              mime_type: adjunto.mime_type,
              extension: adjunto.extension,
              descripcion: adjunto.descripcion,
              created_at: adjunto.created_at,
            })),
        })),
    };
  }
  /**
   * Lista todas las atenciones (ingresos) del trámite con su liquidación,
   * detalles y pagos asociados. Se usa en la pantalla de resumen del
   * expediente para mostrar el acordeón de atenciones/liquidaciones.
   *
   * La relación pago→atención se calcula por rango temporal:
   * pago.created_at ∈ [ingreso.created_at, siguienteIngreso.created_at).
   * Esta regla es consistente con la lógica de negocio donde una nueva
   * liquidación sólo puede crearse cuando la anterior está concluida y pagada.
   *
   * NOTA: La entidad LiquidacionDetalle declara la columna como
   * `arancel_det_id`, pero la BD real usa `arancel_detalle_id`. Para no
   * tocar la entidad (usada por otros módulos), aquí se evita cargar la
   * relación `arancelDetalle` y se resuelve el arancel por separado.
   */
  async obtenerAtencionesVut(id: string): Promise<AtencionesVutResponse> {
    const tramite = await this.buscarPorId(id);

    const ingresos = await this.ingresoRepository.find({
      where: { tramite_id: id, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: {
        arancel_detalle: { arancel_general: true },
      },
      order: { created_at: 'ASC' },
    });

    if (!ingresos.length) {
      return { tramite, atenciones: [] };
    }

    const liquidaciones = await this.dataSource
      .getRepository(Liquidacion)
      .find({
        where: {
          ingreso_tramite_id: In(ingresos.map((i) => i.id)),
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'DESC' },
      });

    const liquidacionIds = liquidaciones.map((l) => l.id);

    // Se leen los detalles con QueryBuilder y se mapea la columna real
    // `arancel_detalle_id` para no depender de la relación `arancelDetalle`
    // (la entidad declara `arancel_det_id`, que no existe en la BD).
    const detallesCrudos: Array<{
      id: string;
      liquidacion_id: string;
      arancel_detalle_id: string;
      cantidad: number;
      precio_unitario: string;
      subtotal: string;
      codigo_certificado: string | null;
      observacion: string | null;
    }> =
      liquidacionIds.length > 0
        ? await this.dataSource.query(
            `SELECT
               ld.id,
               ld.liquidacion_id,
               ld.arancel_detalle_id,
               ld.cantidad,
               ld.precio_unitario,
               ld.sub_total AS subtotal,
               ld.codigo_certificado,
               ld.observacion
             FROM tramite_vut.liquidacion_detalle ld
             WHERE ld.liquidacion_id = ANY($1::uuid[])
               AND ld.estado = 'ACTIVO'
               AND ld._deleted_at IS NULL
             ORDER BY ld._created_at ASC`,
            [liquidacionIds],
          )
        : [];

    // Cargar los aranceles usados por los detalles para mostrar nro/desc.
    const arancelIds = [
      ...new Set(detallesCrudos.map((d) => d.arancel_detalle_id)),
    ];
    const arancelesMap = new Map<
      string,
      { nro_arancel: string; descripcion: string }
    >();
    if (arancelIds.length > 0) {
      const aranceles = await this.arancelDetalleRepository.find({
        where: { id: In(arancelIds) },
        select: { id: true, nro_arancel: true, descripcion: true },
      });
      for (const a of aranceles) {
        arancelesMap.set(a.id, {
          nro_arancel: a.nro_arancel,
          descripcion: a.descripcion,
        });
      }
    }

    const pagos = await this.pagoRepository.find({
      where: { tramite_id: id, estado: 'ACTIVO', deleted_at: IsNull() },
      order: { created_at: 'ASC' },
    });

    const detallesPorLiquidacion = new Map<string, typeof detallesCrudos>();
    for (const detalle of detallesCrudos) {
      const lista = detallesPorLiquidacion.get(detalle.liquidacion_id) ?? [];
      lista.push(detalle);
      detallesPorLiquidacion.set(detalle.liquidacion_id, lista);
    }

    const liquidacionPorIngreso = new Map<string, Liquidacion>();
    for (const liq of liquidaciones) {
      if (!liquidacionPorIngreso.has(liq.ingreso_tramite_id)) {
        liquidacionPorIngreso.set(liq.ingreso_tramite_id, liq);
      }
    }

    const atenciones: AtencionVutResumen[] = ingresos.map((ingreso, index) => {
      const inicio = ingreso.created_at.getTime();
      const siguiente = ingresos[index + 1];
      const fin = siguiente
        ? siguiente.created_at.getTime()
        : Number.POSITIVE_INFINITY;

      const pagosAtencion = pagos.filter((p) => {
        const t = p.created_at.getTime();
        return t >= inicio && t < fin;
      });

      const liquidacionEntity = liquidacionPorIngreso.get(ingreso.id) ?? null;
      const detallesLiq = liquidacionEntity
        ? (detallesPorLiquidacion.get(liquidacionEntity.id) ?? [])
        : [];

      const totalPagadoCentavos = pagosAtencion
        .filter((p) => p.estado_pago === 'PAGADO')
        .reduce((acc, p) => acc + Math.round(Number(p.monto) * 100), 0);
      const totalPagado = (totalPagadoCentavos / 100).toFixed(2);

      const montoTotalCentavos = liquidacionEntity
        ? Math.round(Number(liquidacionEntity.monto_total) * 100)
        : 0;
      const saldoCentavos = Math.max(
        0,
        montoTotalCentavos - totalPagadoCentavos,
      );
      const saldo = (saldoCentavos / 100).toFixed(2);

      let estadoAtencion: AtencionVutResumen['estado_atencion'] =
        'PENDIENTE_LIQUIDACION';
      if (liquidacionEntity) {
        const pagada =
          liquidacionEntity.estado_liquidacion === 'PAGADO' ||
          liquidacionEntity.estado_liquidacion === 'CONCLUIDO' ||
          (montoTotalCentavos > 0 && saldoCentavos === 0);
        estadoAtencion = pagada ? 'CONCLUIDA' : 'EN_CURSO';
      }

      return {
        ingreso_tramite_id: ingreso.id,
        fecha_ingreso: ingreso.fecha,
        estado_ingreso: ingreso.estado,
        estado_atencion: estadoAtencion,
        servicio: {
          id: ingreso.arancel_detalle.id,
          nro_arancel: ingreso.arancel_detalle.nro_arancel,
          descripcion: ingreso.arancel_detalle.descripcion,
          arancel_general:
            ingreso.arancel_detalle.arancel_general?.descripcion ?? null,
        },
        liquidacion: liquidacionEntity
          ? {
              id: liquidacionEntity.id,
              nro_liquidacion: liquidacionEntity.nro_liquidacion,
              fecha: liquidacionEntity.fecha,
              monto_total: liquidacionEntity.monto_total,
              estado_liquidacion: liquidacionEntity.estado_liquidacion,
              estado: liquidacionEntity.estado,
              observacion: liquidacionEntity.observacion,
              detalles: detallesLiq.map((d) => {
                const arancel = arancelesMap.get(d.arancel_detalle_id);
                return {
                  id: d.id,
                  arancel_detalle_id: d.arancel_detalle_id,
                  nro_arancel: arancel?.nro_arancel ?? null,
                  descripcion: arancel?.descripcion ?? null,
                  cantidad: d.cantidad,
                  precio_unitario: d.precio_unitario,
                  subtotal: d.subtotal,
                  codigo_certificado: d.codigo_certificado,
                };
              }),
            }
          : null,
        pagos: pagosAtencion.map((p) => ({
          id: p.id,
          monto: p.monto,
          moneda: p.moneda,
          fecha: p.fecha,
          nro_comprobante: p.nro_comprobante,
          nro_transaccion: p.nro_transaccion,
          tipo_pago: p.tipo_pago,
          estado_pago: p.estado_pago,
          fecha_confirmacion: p.fecha_confirmacion
            ? p.fecha_confirmacion.toISOString()
            : null,
          nombre_pagador: p.nombre_pagador,
          documento_pagador: p.documento_pagador,
          observacion: p.observacion,
          motivo_rechazo: p.motivo_rechazo,
        })),
        total_pagado: totalPagado,
        saldo,
      };
    });

    return { tramite, atenciones };
  }

  async contarNuevaLiquidacionDisponibles(
    tramiteId: string,
  ): Promise<{
    tramite_id: string;
    puede_nueva_liquidacion: boolean;
    disponibles: number;
  }> {
    const tramite = await this.repository.findOne({
      where: { id: tramiteId, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite) {
      throw new NotFoundException('Trámite activo no encontrado.');
    }
    if (tramite.estado_tramite !== 'CONCLUIDO') {
      return {
        tramite_id: tramiteId,
        puede_nueva_liquidacion: false,
        disponibles: 0,
      };
    }

    const ingresos = await this.ingresoRepository.find({
      where: { tramite_id: tramiteId, estado: 'ACTIVO', deleted_at: IsNull() },
      order: { created_at: 'ASC' },
    });
    const ingresoOriginal = ingresos[0];
    if (!ingresoOriginal) {
      return {
        tramite_id: tramiteId,
        puede_nueva_liquidacion: false,
        disponibles: 0,
      };
    }

    const relaciones = await this.dataSource
      .getRepository(ArancelDetalleRelacion)
      .find({
        where: {
          padre_id: ingresoOriginal.arancel_detalle_id,
          tipo_relacion: In(['SECUNDARIO', 'OPCIONAL']),
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
        relations: { hijo: true },
      });

    const usados = new Set(
      ingresos
        .map((ingreso) => ingreso.arancel_detalle_id)
        .filter((id): id is string => Boolean(id)),
    );

    const disponibles = relaciones.filter(
      (relacion) =>
        relacion.hijo &&
        relacion.hijo.estado === 'ACTIVO' &&
        !relacion.hijo._deleted_at &&
        !usados.has(relacion.hijo.id),
    ).length;

    return {
      tramite_id: tramiteId,
      puede_nueva_liquidacion: disponibles > 0,
      disponibles,
    };
  }

  async crearNuevaLiquidacionVut(
    tramiteId: string,
    arancelDetalleId: string,
    usuarioId: string,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const tramiteRepo = manager.getRepository(Tramite);
      const ingresoRepo = manager.getRepository(IngresoTramite);
      const requisitoRepo = manager.getRepository(RequisitoEntregado);
      const reglasRepo = manager.getRepository(ArancelRequisito);
      const relacionRepo = manager.getRepository(ArancelDetalleRelacion);
      const liquidacionRepo = manager.getRepository(Liquidacion);
      const pagoRepo = manager.getRepository(Pago);

      const tramite = await tramiteRepo.findOne({
        where: { id: tramiteId, estado: 'ACTIVO', deleted_at: IsNull() },
        lock: { mode: 'pessimistic_write' },
      });
      if (!tramite)
        throw new NotFoundException('Trámite activo no encontrado.');
      if (tramite.estado_tramite !== 'CONCLUIDO') {
        throw new BadRequestException(
          'Solo se puede iniciar otra liquidación cuando el trámite anterior está concluido.',
        );
      }

      const ingresos = await ingresoRepo.find({
        where: {
          tramite_id: tramiteId,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'ASC' },
      });
      const ingresoOriginal = ingresos[0];
      const ingresoAnterior = ingresos[ingresos.length - 1];
      if (!ingresoOriginal || !ingresoAnterior) {
        throw new NotFoundException(
          'No se encontró el ingreso original del trámite.',
        );
      }

      const liquidacionAnterior = await liquidacionRepo.findOne({
        where: {
          ingreso_tramite_id: ingresoAnterior.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'DESC' },
      });
      if (!liquidacionAnterior) {
        throw new BadRequestException(
          'La liquidación anterior no está registrada.',
        );
      }
      const pagoAnterior = await pagoRepo.findOne({
        where: {
          tramite_id: tramiteId,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
          created_at: MoreThanOrEqual(ingresoAnterior.created_at),
        },
        order: { created_at: 'DESC' },
      });
      if (!pagoAnterior || pagoAnterior.estado_pago !== 'PAGADO') {
        throw new BadRequestException(
          'Registre el pago de la liquidación anterior antes de solicitar una nueva.',
        );
      }

      const relacion = await relacionRepo.findOne({
        where: {
          padre_id: ingresoOriginal.arancel_detalle_id,
          hijo_id: arancelDetalleId,
          tipo_relacion: In(['SECUNDARIO', 'OPCIONAL']),
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
        relations: { hijo: true },
      });
      if (
        !relacion ||
        !relacion.hijo ||
        relacion.hijo.estado !== 'ACTIVO' ||
        relacion.hijo._deleted_at
      ) {
        throw new BadRequestException(
          'Seleccione un arancel secundario u opcional activo del servicio original.',
        );
      }

      const reglas = await reglasRepo.find({
        where: {
          arancel_detalle_id: arancelDetalleId,
          estado: 'ACTIVO',
          _deleted_at: IsNull(),
        },
        order: { orden: 'ASC' },
      });
      if (reglas.length === 0) {
        throw new BadRequestException(
          'El arancel secundario u opcional seleccionado no tiene requisitos configurados. Configure al menos uno antes de iniciar la nueva liquidación.',
        );
      }

      const nuevoIngreso = await ingresoRepo.save(
        ingresoRepo.create({
          tramite_id: tramiteId,
          arancel_detalle_id: arancelDetalleId,
          fecha: new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/La_Paz',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
          }).format(new Date()),
          observacion: `Liquidación adicional del servicio ${ingresoOriginal.arancel_detalle_id}`,
          estado: 'ACTIVO',
          user_created: usuarioId,
        }),
      );
      await requisitoRepo.save(
        reglas.map((regla) =>
          requisitoRepo.create({
            ingreso_tramite_id: nuevoIngreso.id,
            arancel_requisito_id: regla.id,
            estado_revision: 'PENDIENTE',
            observacion: null,
            estado: 'ACTIVO',
            user_created: usuarioId,
          }),
        ),
      );
      // Cada ingreso adicional vuelve a recorrer el wizard desde Documentos.
      tramite.estado_tramite = 'DOCUMENTOS';
      tramite.user_update = usuarioId;
      tramite.updated_at = new Date();
      await tramiteRepo.save(tramite);

      return {
        tramite_id: tramiteId,
        ingreso_tramite_id: nuevoIngreso.id,
        arancel_detalle_id: arancelDetalleId,
        estado_tramite: tramite.estado_tramite,
      };
    });
  }

  async buscarPorNumero(nroTramite: string): Promise<TramiteResponse> {
    const tramite = await this.repository.findOne({
      where: { nro_tramite: nroTramite },
    });
    if (!tramite) throw new NotFoundException('Trámite no encontrado.');
    return this.buscarPorId(tramite.id);
  }

  async actualizar(
    id: string,
    dto: UpdateTramiteDto,
    usuarioId: string,
  ): Promise<TramiteResponse> {
    await impedirEdicionSiPagado(this.repository.manager, id);
    const tramite = await this.repository.findOne({ where: { id } });
    if (!tramite) throw new NotFoundException('Trámite no encontrado.');
    Object.assign(tramite, dto, {
      user_update: usuarioId,
      updated_at: new Date(),
    });
    await this.repository.save(tramite);
    return this.buscarPorId(id);
  }

  async actualizarProgreso(
    id: string,
    estadoTramite: EstadoProgresoTramite,
    usuarioId: string,
  ): Promise<TramiteResponse> {
    if (!['FINALIZACION', 'CONCLUIDO', 'FINALIZADO'].includes(estadoTramite)) {
      await impedirEdicionSiPagado(this.repository.manager, id);
    }
    const tramite = await this.repository.findOne({
      where: { id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite) throw new NotFoundException('Trámite activo no encontrado.');
    if (tramite.estado_tramite === estadoTramite) return this.buscarPorId(id);
    if (tramite.estado_tramite === 'FINALIZADO') {
      throw new BadRequestException(
        'El trámite está finalizado y ya no admite cambios de progreso.',
      );
    }

    if (estadoTramite === 'FINALIZADO') {
      if (tramite.estado_tramite !== 'CONCLUIDO') {
        throw new BadRequestException(
          'Solo se puede finalizar definitivamente un trámite concluido.',
        );
      }
      const pagoConfirmado = await this.pagoRepository.findOne({
        where: {
          tramite_id: tramite.id,
          estado_pago: 'PAGADO',
          deleted_at: IsNull(),
        },
      });
      if (!pagoConfirmado) {
        throw new BadRequestException(
          'Confirme el pago antes de finalizar definitivamente el trámite.',
        );
      }
    }

    if (estadoTramite === 'LIQUIDACION') {
      const ingreso = await this.ingresoRepository.findOne({
        where: {
          tramite_id: tramite.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'DESC' },
      });
      if (!ingreso)
        throw new NotFoundException('No se encontró el ingreso VUT.');
      const requisitos = await this.requisitoEntregadoRepository.find({
        where: {
          ingreso_tramite_id: ingreso.id,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
      });
      if (requisitos.length === 0) {
        throw new BadRequestException(
          'El arancel detalle no tiene requisitos configurados. Configure al menos uno antes de avanzar a la liquidación.',
        );
      }
      if (requisitos.some((item) => item.estado_revision !== 'VERIFICADO')) {
        throw new BadRequestException(
          'Verifique todos los requisitos antes de avanzar a la liquidación.',
        );
      }
    }

    if (
      estadoTramite === 'CONCLUIDO' &&
      tramite.estado_tramite !== 'FINALIZACION'
    ) {
      throw new BadRequestException(
        'Registre el pago antes de finalizar el trámite.',
      );
    }
    if (estadoTramite === 'CONCLUIDO') {
      const pagoConfirmado = await this.pagoRepository.findOne({
        where: {
          tramite_id: tramite.id,
          estado_pago: 'PAGADO',
          deleted_at: IsNull(),
        },
      });
      if (!pagoConfirmado) {
        throw new BadRequestException(
          'Confirme el pago antes de concluir el trámite.',
        );
      }
    }

    tramite.estado_tramite = estadoTramite;
    tramite.user_update = usuarioId;
    tramite.updated_at = new Date();
    await this.repository.save(tramite);
    return this.buscarPorId(id);
  }

  async cambiarEstado(id: string, usuarioId: string): Promise<TramiteResponse> {
    await impedirEdicionSiPagado(this.repository.manager, id);
    const tramite = await this.repository.findOne({ where: { id } });
    if (!tramite) throw new NotFoundException('Trámite no encontrado.');
    tramite.estado = tramite.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    tramite.user_update = usuarioId;
    tramite.updated_at = new Date();
    await this.repository.save(tramite);
    return this.buscarPorId(id);
  }

  /** Alias conservado para archivos de los controladores VUT retirados. */
  async obtenerTramiteActivo(id: string): Promise<Tramite> {
    const tramite = await this.repository.findOne({
      where: { id, estado: 'ACTIVO' },
    });
    if (!tramite || tramite.deleted_at)
      throw new NotFoundException('Trámite activo no encontrado.');
    return tramite;
  }

  /** Alias conservado para archivos de los controladores VUT retirados. */
  async verificarTramiteActivo(id: string): Promise<void> {
    await this.obtenerTramiteActivo(id);
  }

  private async esAdministrador(usuarioId: string): Promise<boolean> {
    const asignacion = await this.usuarioRolRepository
      .createQueryBuilder('usuario_rol')
      .innerJoin('usuario_rol.rol', 'rol')
      .where('usuario_rol.usuario_id = :usuarioId', { usuarioId })
      .andWhere('usuario_rol.estado = :estado', { estado: 'ACTIVO' })
      .andWhere('usuario_rol.deletedAt IS NULL')
      .andWhere('rol.codigo = :codigo', {
        codigo: 'ADMINISTRADOR',
      })
      .andWhere('rol.estado = :estadoRol', {
        estadoRol: 'ACTIVO',
      })
      .andWhere('rol.deletedAt IS NULL')
      .getOne();

    return !!asignacion;
  }
  async actualizarCompleto(
    tramiteId: string,
    dto: ActualizarTramiteCompletoDto,
    usuarioId: string,
  ): Promise<TramiteResponse> {
    await impedirEdicionSiPagado(this.repository.manager, tramiteId);
    // 1. Validaciones de cabecera
    const tramite = await this.repository.findOne({
      where: { id: tramiteId, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite) throw new NotFoundException('Trámite activo no encontrado.');
    if (tramite.estado_tramite === 'FINALIZADO') {
      throw new BadRequestException(
        'El trámite está finalizado y ya no admite cambios.',
      );
    }

    const tipo = await this.dataSource.getRepository(TipoTramite).findOne({
      where: { id: dto.tipo_tramite_id, estado: 'ACTIVO' },
    });
    if (!tipo) {
      throw new BadRequestException(
        'El tipo de trámite no existe o está inactivo.',
      );
    }

    // 2. Validaciones de arancel
    const arancel = await this.arancelDetalleRepository.findOne({
      where: {
        id: dto.arancel_detalle_id,
        estado: 'ACTIVO',
        _deleted_at: IsNull(),
      },
    });
    if (!arancel) {
      throw new BadRequestException(
        'El arancel detalle no existe o está inactivo.',
      );
    }

    // ✅ El arancel general del detalle es una FK directa:
    // arancel_detalle.arancel_general_id. No hace falta buscar
    // en ArancelDetalleRelacion (esa tabla es para relaciones
    // entre detalles, no para la pertenencia al general).
    if (arancel.arancel_general_id !== dto.arancel_general_id) {
      throw new BadRequestException(
        `El arancel detalle "${arancel.nro_arancel}" no pertenece al arancel general indicado.`,
      );
    }

    // 3. Validaciones de titular
    const tieneNatural = Boolean(dto.titular?.persona_natural_id);
    const tieneJuridica = Boolean(dto.titular?.persona_juridica_id);
    if (tieneNatural === tieneJuridica) {
      throw new BadRequestException(
        'Debe indicar exactamente una persona titular: natural o jurídica.',
      );
    }
    if (dto.titular.persona_natural_id) {
      const persona = await this.dataSource
        .getRepository(PersonaNatural)
        .findOne({
          where: {
            id: dto.titular.persona_natural_id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
        });
      if (!persona) {
        throw new NotFoundException(
          'La persona natural titular no existe o no está activa.',
        );
      }
    }
    if (dto.titular.persona_juridica_id) {
      const persona = await this.dataSource
        .getRepository(PersonaJuridica)
        .findOne({
          where: {
            id: dto.titular.persona_juridica_id,
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
        });
      if (!persona) {
        throw new NotFoundException(
          'La persona jurídica titular no existe o no está activa.',
        );
      }
    }

    // 4. Validaciones de representantes
    const representantesSolicitados = [...new Set(dto.representantes ?? [])];
    if (
      dto.titular.persona_natural_id &&
      representantesSolicitados.includes(dto.titular.persona_natural_id)
    ) {
      throw new BadRequestException(
        'El titular no puede repetirse como representante.',
      );
    }
    if (representantesSolicitados.length) {
      const personas = await this.dataSource
        .getRepository(PersonaNatural)
        .find({
          where: {
            id: In(representantesSolicitados),
            estado: 'ACTIVO',
            deletedAt: IsNull(),
          },
        });
      if (personas.length !== representantesSolicitados.length) {
        throw new NotFoundException(
          'Una o más personas representantes no existen o no están activas.',
        );
      }
    }

    // 5. Transacción única
    await this.dataSource.transaction(async (manager) => {
      const tramiteRepo = manager.getRepository(Tramite);
      const ingresoRepo = manager.getRepository(IngresoTramite);
      const personaRepo = manager.getRepository(TramitePersona);
      const ahora = new Date();

      // 5.1 Cabecera del trámite
      tramite.tipo_tramite_id = dto.tipo_tramite_id;
      if (dto.fecha_ingreso) tramite.fecha_ingreso = dto.fecha_ingreso;
      tramite.observaciones = dto.observaciones?.trim() || null;
      tramite.user_update = usuarioId;
      tramite.updated_at = ahora;
      await tramiteRepo.save(tramite);

      // 5.2 Ingreso original: cambiar arancel detalle si aún no hay liquidación
      const ingresoOriginal = await ingresoRepo.findOne({
        where: {
          tramite_id: tramiteId,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
        order: { created_at: 'ASC' },
      });
      if (!ingresoOriginal) {
        throw new NotFoundException(
          'No se encontró el ingreso original del trámite.',
        );
      }

      const cambioArancel =
        ingresoOriginal.arancel_detalle_id !== dto.arancel_detalle_id;

      if (cambioArancel) {
        // ¿Hay liquidación sobre el ingreso original? Si sí, no se puede cambiar.
        const liquidacion = await manager.getRepository(Liquidacion).findOne({
          where: {
            ingreso_tramite_id: ingresoOriginal.id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
        if (liquidacion) {
          throw new BadRequestException(
            'No se puede cambiar el arancel del trámite porque ya tiene una liquidación generada.',
          );
        }
        // ¿Hay pagos sobre el trámite? Si sí, tampoco.
        const pago = await manager.getRepository(Pago).findOne({
          where: {
            tramite_id: tramiteId,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
        if (pago) {
          throw new BadRequestException(
            'No se puede cambiar el arancel del trámite porque ya tiene pagos registrados.',
          );
        }

        // Reemplazar reglas de requisitos del ingreso
        const reglasRepo = manager.getRepository(ArancelRequisito);
        const reglas = await reglasRepo.find({
          where: {
            arancel_detalle_id: dto.arancel_detalle_id,
            estado: 'ACTIVO',
            _deleted_at: IsNull(),
          },
          order: { orden: 'ASC' },
        });
        if (reglas.length === 0) {
          throw new BadRequestException(
            'El arancel detalle seleccionado no tiene requisitos configurados.',
          );
        }

        // Inactivar requisitos entregados actuales
        const requisitoRepo = manager.getRepository(RequisitoEntregado);
        const requisitosActuales = await requisitoRepo.find({
          where: {
            ingreso_tramite_id: ingresoOriginal.id,
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
        for (const r of requisitosActuales) {
          r.estado = 'INACTIVO';
          r.deleted_at = ahora;
          r.user_delete = usuarioId;
          await requisitoRepo.save(r);
        }

        // Crear nuevos requisitos
        await requisitoRepo.save(
          reglas.map((regla) =>
            requisitoRepo.create({
              ingreso_tramite_id: ingresoOriginal.id,
              arancel_requisito_id: regla.id,
              estado_revision: 'PENDIENTE',
              observacion: null,
              estado: 'ACTIVO',
              user_created: usuarioId,
            }),
          ),
        );

        // Actualizar ingreso
        ingresoOriginal.arancel_detalle_id = dto.arancel_detalle_id;
        if (dto.fecha_ingreso) ingresoOriginal.fecha = dto.fecha_ingreso;
        ingresoOriginal.observacion = dto.observaciones?.trim() || null;
        ingresoOriginal.user_update = usuarioId;
        ingresoOriginal.updated_at = ahora;
        await ingresoRepo.save(ingresoOriginal);

        // Volver al paso de documentos
        tramite.estado_tramite = 'DOCUMENTOS';
        await tramiteRepo.save(tramite);
      } else if (dto.fecha_ingreso) {
        // Aunque no cambie el arancel, sincronizamos la fecha del ingreso
        ingresoOriginal.fecha = dto.fecha_ingreso;
        ingresoOriginal.user_update = usuarioId;
        ingresoOriginal.updated_at = ahora;
        await ingresoRepo.save(ingresoOriginal);
      }

      // 5.3 Titular: inactivar actual y crear nuevo
      const titularesActuales = await personaRepo.find({
        where: {
          tramite_id: tramiteId,
          titular: true,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
      });
      for (const t of titularesActuales) {
        t.titular = false;
        t.estado = 'INACTIVO';
        t.deleted_at = ahora;
        t.user_delete = usuarioId;
        t.user_update = null;
        await personaRepo.save(t);
      }
      await personaRepo.save(
        personaRepo.create({
          tramite_id: tramiteId,
          persona_natural_id: dto.titular.persona_natural_id ?? null,
          persona_juridica_id: dto.titular.persona_juridica_id ?? null,
          titular: true,
          observacion: null,
          estado: 'ACTIVO',
          user_created: usuarioId,
        }),
      );

      // 5.3.1 Titulares adicionales
      const titularesAdicionalesSolicitados = [...new Set(dto.titulares_adicionales ?? [])];
      for (const personaId of titularesAdicionalesSolicitados) {
        await personaRepo.save(
          personaRepo.create({
            tramite_id: tramiteId,
            persona_natural_id: personaId,
            persona_juridica_id: null,
            titular: true,
            observacion: null,
            estado: 'ACTIVO',
            user_created: usuarioId,
          }),
        );
      }

      // 5.4 Representantes: inactivar los que sobran, crear los nuevos
      const representantesActuales = await personaRepo.find({
        where: {
          tramite_id: tramiteId,
          titular: false,
          estado: 'ACTIVO',
          deleted_at: IsNull(),
        },
      });
      const idsActuales = new Set(
        representantesActuales
          .map((r) => r.persona_natural_id)
          .filter(Boolean) as string[],
      );
      for (const r of representantesActuales) {
        if (
          !r.persona_natural_id ||
          !representantesSolicitados.includes(r.persona_natural_id)
        ) {
          r.estado = 'INACTIVO';
          r.deleted_at = ahora;
          r.user_delete = usuarioId;
          r.user_update = null;
          await personaRepo.save(r);
        }
      }
      for (const personaId of representantesSolicitados) {
        if (idsActuales.has(personaId)) continue;
        await personaRepo.save(
          personaRepo.create({
            tramite_id: tramiteId,
            persona_natural_id: personaId,
            persona_juridica_id: null,
            titular: false,
            observacion: null,
            estado: 'ACTIVO',
            user_created: usuarioId,
          }),
        );
      }
    });

    return this.buscarPorId(tramiteId);
  }
  async obtenerParaEdicion(id: string) {
    const tramite = await this.repository.findOne({
      where: { id, estado: 'ACTIVO', deleted_at: IsNull() },
      relations: {
        tipo_tramite: true,
        personas: {
          persona_natural: true,
          persona_juridica: true,
        },
      },
    });
    if (!tramite) throw new NotFoundException('Trámite no encontrado.');

    // Ingreso original con su arancel detalle
    const ingreso = await this.ingresoRepository.findOne({
      where: { tramite_id: id, estado: 'ACTIVO', deleted_at: IsNull() },
      order: { created_at: 'ASC' },
      relations: { arancel_detalle: true },
    });

    // ✅ arancel_general_id vive directo en ArancelDetalle
    const arancelGeneralId =
      ingreso?.arancel_detalle?.arancel_general_id ?? null;
    const arancelDetalleId = ingreso?.arancel_detalle_id ?? null;

    const personasActivas = tramite.personas?.filter(
      (p) => p.estado === 'ACTIVO' && !p.deleted_at,
    ) ?? [];
    
    const titulares = personasActivas.filter((p) => p.titular);
    const titular = titulares.length > 0 ? titulares[0] : null;
    const titulares_adicionales = titulares.length > 1 ? titulares.slice(1) : [];
    const representantes = personasActivas.filter((p) => !p.titular);

    const nombreDe = (p: TramitePersona) =>
      p.persona_natural
        ? [
            p.persona_natural.nombres,
            p.persona_natural.apellido_paterno,
            p.persona_natural.apellido_materno,
          ]
            .filter(Boolean)
            .join(' ')
        : (p.persona_juridica?.razon_social ?? '—');

    const documentoDe = (p: TramitePersona) =>
      p.persona_natural
        ? `${p.persona_natural.tipo_documento} ${p.persona_natural.numero_documento}`
        : p.persona_juridica?.nit
          ? `NIT ${p.persona_juridica.nit}`
          : null;

    return {
      id: tramite.id,
      nro_tramite: tramite.nro_tramite,
      tipo_tramite_id: tramite.tipo_tramite_id,
      arancel_general_id: arancelGeneralId,
      arancel_detalle_id: arancelDetalleId,
      fecha_ingreso: tramite.fecha_ingreso,
      observaciones: tramite.observaciones,
      titular: titular
        ? {
            persona_natural_id: titular.persona_natural_id,
            persona_juridica_id: titular.persona_juridica_id,
            nombre: nombreDe(titular),
            documento: documentoDe(titular),
            tipo: titular.persona_natural_id ? 'NATURAL' : 'JURIDICA',
          }
        : null,
      titulares_adicionales: titulares_adicionales.map((p) => ({
        persona_natural_id: p.persona_natural_id,
        persona_juridica_id: p.persona_juridica_id,
        nombre: nombreDe(p),
        documento: documentoDe(p),
        tipo: p.persona_natural_id ? 'NATURAL' : 'JURIDICA',
      })),
      representantes: representantes.map((p) => ({
        persona_natural_id: p.persona_natural_id,
        persona_juridica_id: p.persona_juridica_id,
        nombre: nombreDe(p),
        documento: documentoDe(p),
        tipo: p.persona_natural_id ? 'NATURAL' : 'JURIDICA',
      })),
    };
  }
}
