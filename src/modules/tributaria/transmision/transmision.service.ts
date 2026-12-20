import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  FindOptionsWhere,
  In,
  IsNull,
  Not,
  Repository,
} from 'typeorm';

import { Transmision } from './entities/transmision.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { Pago } from 'src/modules/pago/pago/entities/pago.entity';
import { impedirEdicionSiPagado } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import { CalculoTributario } from '../calculo-tributario/entities/calculo-tributario.entity';
import { FormularioDeclaracionService } from '../calculo-tributario/formulario/formulario-declaracion.service';
import { SubtipoTramite } from '../subtipo-tramite/entities/subtipo-tramite.entity';
import { Inmueble } from '../inmueble/entities/inmueble.entity';
import { Mueble } from '../mueble/entities/mueble.entity';
import { CreateTransmisionDto } from './dto/create-transmision.dto';
import { UpdateTransmisionDto } from './dto/update-transmision.dto';
import { QueryTransmisionDto } from './dto/query-transmision.dto';
import {
  TransmisionCreateResponse,
  TransmisionMessageResponse,
  TransmisionResponse,
} from './interface/transmision-response.interface';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { mapearRespuesta } from './util/map-response-transmision.util';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { TipoTramite } from 'src/modules/tramite/tipo-tramite/entities/tipo-tramite.entity';
import { PersonaNatural } from 'src/modules/catalogo/persona-natural/entities/persona-natural.entity';
import { PersonaJuridica } from 'src/modules/catalogo/persona-juridica/entities/persona-juridica.entity';
import { RequisitoTributario } from '../requisito-tributario/entities/requisito-tributario.entity';
import { RequisitoTransmision } from '../requisito-transmision/entities/requisito-transmision.entity';
import { IniciarAtencionTributariaDto } from './dto/iniciar-atencion-tributaria.dto';
import { AtencionTributariaCreateResponse } from './interface/transmision-response.interface';
import { TramitePersona } from 'src/modules/tramite/tramite-persona/entities/tramite-persona.entity';
import { VerificacionFormularioResponse } from './interface/transmision-verificacion.interface';
import { SujetoTransmision } from '../sujeto-transmision/entities/sujeto-transmision.entity';
import { join } from 'path';

/**
 * Módulo: Tributaria - Transmisión
 * Archivo: transmision.service.ts
 * Descripción:
 * Lógica de negocio para gestionar transmisiones.
 *
 * Desarrollado por: Ronald - Fecha: 2026-11-15
 */
@Injectable()
export class TransmisionService {
  private readonly logger = new Logger(TransmisionService.name);
  private readonly pasosAtencion = [
    'SOLICITUD',
    'DOCUMENTOS',
    'PARTICIPANTES',
    'BIEN_SERVICIOS',
    'LIQUIDACION',
    'PAGO',
    'FINALIZACION',
  ];

  constructor(
    private readonly formularioTributario: FormularioDeclaracionService,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,
    @InjectRepository(SubtipoTramite)
    private readonly subtipoRepository: Repository<SubtipoTramite>,
    @InjectRepository(Inmueble)
    private readonly inmuebleRepository: Repository<Inmueble>,
    @InjectRepository(Mueble)
    private readonly muebleRepository: Repository<Mueble>,
    private readonly dataSource: DataSource,
    @InjectRepository(Pago)
    private readonly pagoRepository: Repository<Pago>,
    @InjectRepository(SujetoTransmision)
    private readonly sujetoTransmisionRepository: Repository<SujetoTransmision>,
    private readonly formularioDeclaracionService: FormularioDeclaracionService,
  ) {}

  async iniciarAtencion(
    dto: IniciarAtencionTributariaDto,
    idUsuario: string,
  ): Promise<AtencionTributariaCreateResponse> {
    if (Boolean(dto.persona_natural_id) === Boolean(dto.persona_juridica_id)) {
      throw new BadRequestException(
        'Seleccione una persona natural o jurídica.',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const tipoRepository = manager.getRepository(TipoTramite);
      const subtipoRepository = manager.getRepository(SubtipoTramite);
      const naturalRepository = manager.getRepository(PersonaNatural);
      const juridicaRepository = manager.getRepository(PersonaJuridica);
      const tramiteRepository = manager.getRepository(Tramite);
      const transmisionRepository = manager.getRepository(Transmision);
      const requisitoRepository = manager.getRepository(RequisitoTributario);
      const requisitoEntregadoRepository =
        manager.getRepository(RequisitoTransmision);
      // ✅ CAMBIO: repositorio de TramitePersona para registrar al titular
      const tramitePersonaRepository = manager.getRepository(TramitePersona);

      const tipo = await tipoRepository.findOne({
        where: {
          id: dto.tipo_tramite_id,
          grupo: 'TRIBUTARIO',
          estado: 'ACTIVO',
        },
      });
      if (!tipo) {
        throw new BadRequestException(
          'Seleccione un tipo de trámite activo del grupo TRIBUTARIO.',
        );
      }

      const subtipo = await subtipoRepository.findOne({
        where: {
          id: dto.subtipo_tramite_id,
          tipo_tramite_id: tipo.id,
          estado: 'ACTIVO',
        },
      });
      if (!subtipo) {
        throw new BadRequestException(
          'El subtipo no corresponde al tipo de trámite seleccionado.',
        );
      }

      const requisitosConfigurados = await requisitoRepository.find({
        where: {
          tipo_tramite_id: tipo.id,
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
        order: { orden: 'ASC' },
      });
      if (requisitosConfigurados.length === 0) {
        throw new BadRequestException(
          'El tipo de trámite tributario seleccionado no tiene requisitos configurados. Configure al menos uno antes de iniciar la atención.',
        );
      }

      if (dto.persona_natural_id) {
        const persona = await naturalRepository.findOne({
          where: { id: dto.persona_natural_id, estado: 'ACTIVO' },
        });
        if (!persona)
          throw new BadRequestException(
            'La persona natural no existe o está inactiva.',
          );
      }
      if (dto.persona_juridica_id) {
        const persona = await juridicaRepository.findOne({
          where: { id: dto.persona_juridica_id, estado: 'ACTIVO' },
        });
        if (!persona)
          throw new BadRequestException(
            'La persona jurídica no existe o está inactiva.',
          );
      }

      const gestion = new Date().getFullYear();
      await manager.query('SELECT pg_advisory_xact_lock($1, $2)', [
        73521,
        gestion,
      ]);
      const total = await tramiteRepository.count({ where: { gestion } });
      const nroTramite = `${gestion}-${String(total + 1).padStart(6, '0')}`;
      const totalLiquidaciones = await transmisionRepository.count({
        where: { nro_liquidacion: Not(IsNull()) },
      });
      const nroLiquidacion = `${gestion}-${String(totalLiquidaciones + 1).padStart(6, '0')}-LIQ`;
      const fechaIngreso =
        dto.fecha_ingreso ?? new Date().toISOString().slice(0, 10);

      // ✅ CAMBIO: se crea el Tramite SIN persona_natural_id/persona_juridica_id,
      // porque esas columnas ya no existen en la entidad Tramite.
      const tramite = await tramiteRepository.save(
        tramiteRepository.create({
          tipo_tramite_id: tipo.id,
          nro_tramite: nroTramite,
          fecha_ingreso: fechaIngreso,
          gestion,
          observaciones: dto.observaciones?.trim() || null,
          estado_tramite: 'SOLICITUD',
          estado: 'ACTIVO',
          user_created: idUsuario,
        }),
      );

      // ✅ CAMBIO: el titular se registra vía TramitePersona
      // dentro de la misma transacción atómica.
      await tramitePersonaRepository.save(
        tramitePersonaRepository.create({
          tramite_id: tramite.id,
          persona_natural_id: dto.persona_natural_id ?? null,
          persona_juridica_id: dto.persona_juridica_id ?? null,

          titular: true,
          observacion: null,
          estado: 'ACTIVO',
          user_created: idUsuario,
        }),
      );

      const transmision = await transmisionRepository.save(
        transmisionRepository.create({
          tramite_id: tramite.id,
          subtipo_tramite_id: subtipo.id,
          inmueble_id: null,
          mueble_id: null,
          fecha_hecho_generador: null,
          nro_liquidacion: nroLiquidacion,
          fecha_liquidacion: null,
          estado_transmision: 'NORMAL',
          observaciones: dto.observaciones?.trim() || null,
          estado: 'ACTIVO',
          _user_created: idUsuario,
          usuario_creador: { id: idUsuario } as Usuario,
        }),
      );

      await requisitoEntregadoRepository.save(
        requisitosConfigurados.map((requisito) =>
          requisitoEntregadoRepository.create({
            transmision_id: transmision.id,
            requisito_trib_id: requisito.id,
            estado_revision: 'PENDIENTE',
            entregado: false,
            observaciones: null,
            estado: 'ACTIVO',
            _user_created: idUsuario,
            usuario_creador: { id: idUsuario } as Usuario,
          }),
        ),
      );

      return {
        message: 'La atención tributaria se inició correctamente.',
        tramite_id: tramite.id,
        transmision_id: transmision.id,
        nro_tramite: tramite.nro_tramite,
        estado_tramite: tramite.estado_tramite,
      };
    });
  }

  private validarBienUnico(
    inmuebleId: string | null | undefined,
    muebleId: string | null | undefined,
  ): void {
    const tieneInmueble = !!inmuebleId;
    const tieneMueble = !!muebleId;

    if (tieneInmueble && tieneMueble) {
      throw new BadRequestException(
        'Una transmisión no puede tener inmueble y mueble a la vez.',
      );
    }

    if (!tieneInmueble && !tieneMueble) {
      throw new BadRequestException(
        'Una transmisión debe tener exactamente un bien: inmueble o mueble.',
      );
    }
  }

  async crear(
    dto: CreateTransmisionDto,
    idUsuario: string,
  ): Promise<TransmisionCreateResponse> {
    const tramite = await this.tramiteRepository.findOne({
      where: { id: dto.tramite_id },
    });
    if (!tramite) {
      throw new BadRequestException('No existe el trámite indicado.');
    }

    const subtipo = await this.subtipoRepository.findOne({
      where: { id: dto.subtipo_tramite_id },
    });
    if (!subtipo) {
      throw new BadRequestException(
        'No existe el subtipo de trámite indicado.',
      );
    }

    this.validarBienUnico(dto.inmueble_id, dto.mueble_id);

    if (dto.inmueble_id) {
      const inmueble = await this.inmuebleRepository.findOne({
        where: { id: dto.inmueble_id },
      });
      if (!inmueble) {
        throw new BadRequestException('No existe el inmueble indicado.');
      }
    }

    if (dto.mueble_id) {
      const mueble = await this.muebleRepository.findOne({
        where: { id: dto.mueble_id },
      });
      if (!mueble) {
        throw new BadRequestException('No existe el mueble indicado.');
      }
    }

    const existente = await this.transmisionRepository.findOne({
      where: { tramite_id: dto.tramite_id },
    });
    if (existente) {
      throw new ConflictException(
        'Ya existe una transmisión registrada para ese trámite.',
      );
    }

    const entidad = this.transmisionRepository.create({
      ...dto,
      estado: 'ACTIVO',
      _user_created: idUsuario,
      usuario_creador: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.transmisionRepository.save(entidad);
      return {
        message: 'Transmisión registrada correctamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una transmisión registrada para ese trámite.',
        );
      }
      this.logger.error(
        `Error al crear transmisión. Trámite: ${dto.tramite_id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async listar(
    query: QueryTransmisionDto,
  ): Promise<PaginatedResponse<TransmisionResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      tramite_id,
      subtipo_tramite_id,
      tipo_tramite_id,
      estado_transmision,
      tipo_bien,
      status,
      sortBy,
      sortOrder,
    } = query;

    const camposOrdenamiento: Record<string, keyof Transmision> = {
      createdAt: 'createdAt',
      fecha_hecho_generador: 'fecha_hecho_generador',
    };
    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    const filtros: FindOptionsWhere<Transmision> = {};

    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    if (tramite_id) {
      filtros.tramite_id = tramite_id;
    }

    if (subtipo_tramite_id) {
      filtros.subtipo_tramite_id = subtipo_tramite_id;
    }

    if (estado_transmision) {
      filtros.estado_transmision = estado_transmision;
    }

    try {
      const builder = this.transmisionRepository
        .createQueryBuilder('transmision')
        .leftJoinAndSelect('transmision.subtipo_tramite', 'subtipo')
        .leftJoinAndSelect('transmision.inmueble', 'inmueble')
        .leftJoinAndSelect('transmision.mueble', 'mueble')
        .leftJoinAndSelect('transmision.tramite', 'tramite')
        .leftJoinAndSelect('tramite.tipo_tramite', 'tipoTramite')
        // ✅ CAMBIO: se une el titular desde tramite.personas (tramite_persona),
        // ya que Tramite ya no tiene persona_natural/persona_juridica.
        .leftJoinAndSelect(
          'tramite.personas',
          'tp',
          'tp.titular = true AND tp.estado = :estadoTp AND tp._deleted_at IS NULL',
          { estadoTp: 'ACTIVO' },
        )
        .leftJoinAndSelect('tp.persona_natural', 'personaNatural')
        .leftJoinAndSelect('tp.persona_juridica', 'personaJuridica')
        .leftJoinAndSelect('transmision.usuario_creador', 'creador')
        .leftJoinAndSelect('transmision.usuario_actualizador', 'actualizador');

      if (filtros.estado) {
        builder.andWhere('transmision.estado = :estado', {
          estado: filtros.estado,
        });
      }
      if (filtros.tramite_id) {
        builder.andWhere('transmision.tramite_id = :tramiteId', {
          tramiteId: filtros.tramite_id,
        });
      }
      if (filtros.subtipo_tramite_id) {
        builder.andWhere('transmision.subtipo_tramite_id = :subtipoId', {
          subtipoId: filtros.subtipo_tramite_id,
        });
      }
      if (tipo_tramite_id) {
        builder.andWhere('tipoTramite.id = :tipoTramiteId', {
          tipoTramiteId: tipo_tramite_id,
        });
      }
      // Filtro por tipo de bien (inmueble / mueble).
      if (tipo_bien === 'INMUEBLE') {
        builder.andWhere('transmision.inmueble_id IS NOT NULL');
      } else if (tipo_bien === 'MUEBLE') {
        builder.andWhere('transmision.mueble_id IS NOT NULL');
      }
      if (filtros.estado_transmision) {
        builder.andWhere(
          'transmision.estado_transmision = :estadoTransmision',
          {
            estadoTransmision: filtros.estado_transmision,
          },
        );
      }
      if (search?.trim()) {
        const busqueda = `%${search.trim()}%`;
        builder.andWhere(
          `(
            tramite.nro_tramite ILIKE :busqueda OR
            tipoTramite.nombre ILIKE :busqueda OR
            subtipo.nombre ILIKE :busqueda OR
            CONCAT_WS(' ', personaNatural.nombres, personaNatural.apellido_paterno, personaNatural.apellido_materno) ILIKE :busqueda OR
            personaNatural.numero_documento ILIKE :busqueda OR
            personaJuridica.razon_social ILIKE :busqueda OR
            personaJuridica.nit ILIKE :busqueda OR
            inmueble.direccion ILIKE :busqueda OR
            inmueble.numero_inmueble ILIKE :busqueda OR
            inmueble.codigo_catastral ILIKE :busqueda OR
            mueble.numero_mueble ILIKE :busqueda OR
            mueble.descripcion ILIKE :busqueda OR
            mueble.placa ILIKE :busqueda OR
            mueble.matricula ILIKE :busqueda
          )`,
          { busqueda },
        );
      }

      const [entidades, total] = await builder
        .orderBy(`transmision.${campoOrdenamiento}`, sortOrder ?? 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const tramiteIds = [
        ...new Set(entidades.map((entidad) => entidad.tramite_id)),
      ];
      const pagos = tramiteIds.length
        ? await this.dataSource.getRepository(Pago).find({
            where: {
              tramite_id: In(tramiteIds),
              estado: 'ACTIVO',
              deleted_at: IsNull(),
            },
            order: { created_at: 'DESC' },
          })
        : [];
      const estadoPagoPorTramite = new Map<string, string>();
      for (const pago of pagos) {
        if (!estadoPagoPorTramite.has(pago.tramite_id)) {
          estadoPagoPorTramite.set(pago.tramite_id, pago.estado_pago);
        }
      }

      const totalPages = Math.ceil(total / limit);

      return {
        items: entidades.map((entidad) => ({
          ...mapearRespuesta(entidad),
          estado_pago: estadoPagoPorTramite.get(entidad.tramite_id) ?? null,
        })),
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
        `Error al listar transmisiones. Página: ${page}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async buscarPorId(id: string): Promise<TransmisionResponse> {
    const entidad = await this.transmisionRepository.findOne({
      where: { id },
      relations: {
        subtipo_tramite: true,
        inmueble: { municipio: { provincia: true } },
        mueble: true,
        // ✅ CAMBIO: el titular ahora cuelga de tramite.personas
        tramite: {
          personas: {
            persona_natural: true,
            persona_juridica: true,
          },
          tipo_tramite: true,
        },
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión solicitada.');
    }

    return mapearRespuesta(entidad);
  }

  async actualizar(
    id: string,
    dto: UpdateTransmisionDto,
    idUsuario: string,
  ): Promise<TransmisionMessageResponse> {
    const entidad = await this.transmisionRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión solicitada.');
    }

    if (entidad.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar una transmisión inactiva.',
      );
    }

    await impedirEdicionSiPagado(
      this.transmisionRepository.manager,
      entidad.tramite_id,
    );

    if (dto.tramite_id && dto.tramite_id !== entidad.tramite_id) {
      const tramite = await this.tramiteRepository.findOne({
        where: { id: dto.tramite_id },
      });
      if (!tramite) {
        throw new BadRequestException('No existe el trámite indicado.');
      }
    }

    if (
      dto.subtipo_tramite_id &&
      dto.subtipo_tramite_id !== entidad.subtipo_tramite_id
    ) {
      const subtipo = await this.subtipoRepository.findOne({
        where: { id: dto.subtipo_tramite_id },
      });
      if (!subtipo) {
        throw new BadRequestException(
          'No existe el subtipo de trámite indicado.',
        );
      }
    }

    const inmuebleId =
      dto.inmueble_id !== undefined ? dto.inmueble_id : entidad.inmueble_id;
    const muebleId =
      dto.mueble_id !== undefined ? dto.mueble_id : entidad.mueble_id;
    this.validarBienUnico(inmuebleId, muebleId);

    Object.assign(entidad, dto);
    entidad._user_update = idUsuario;
    entidad.usuario_actualizador = { id: idUsuario } as Usuario;

    try {
      await this.transmisionRepository.save(entidad);
      return {
        message: 'Transmisión actualizada correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una transmisión registrada para ese trámite.',
        );
      }
      this.logger.error(
        `Error al actualizar transmisión. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async actualizarProgreso(
    id: string,
    estadoTramite: string,
    idUsuario: string,
  ): Promise<TransmisionResponse> {
    await this.dataSource.transaction(async (manager) => {
      const transmisionRepository = manager.getRepository(Transmision);
      const tramiteRepository = manager.getRepository(Tramite);
      const entidad = await transmisionRepository.findOne({
        where: { id, estado: 'ACTIVO' },
      });
      if (!entidad) {
        throw new NotFoundException('No se encontró la transmisión activa.');
      }

      const tramite = await tramiteRepository.findOne({
        where: { id: entidad.tramite_id, estado: 'ACTIVO' },
      });
      if (!tramite) {
        throw new NotFoundException(
          'No se encontró el trámite activo asociado.',
        );
      }

      if (tramite.estado_tramite === 'FINALIZADO') {
        if (estadoTramite === 'FINALIZADO') return;
        throw new BadRequestException(
          'El trámite está finalizado y ya no admite cambios de progreso.',
        );
      }

      if (!['FINALIZACION', 'FINALIZADO'].includes(estadoTramite)) {
        await impedirEdicionSiPagado(manager, tramite.id);
      }

      if (estadoTramite === 'FINALIZADO') {
        const calculo = await manager.getRepository(CalculoTributario).findOne({
          where: {
            transmision_id: entidad.id,
            estado: 'ACTIVO',
            vigente: true,
            deletedAt: IsNull(),
          },
        });
        const exencionValida =
          calculo?.parametros_aplicados?.es_exencion === true &&
          calculo.parametros_aplicados?.contribuyente === 'JURIDICA' &&
          Number(calculo.exencion) === 100 &&
          Number(calculo.total_pagar) === 0 &&
          ['LIQUIDACION', 'FINALIZACION'].includes(tramite.estado_tramite);
        const pagoConfirmado = await manager.getRepository(Pago).findOne({
          where: {
            tramite_id: tramite.id,
            estado_pago: 'PAGADO',
            estado: 'ACTIVO',
            deleted_at: IsNull(),
          },
        });
        if (!pagoConfirmado && !exencionValida) {
          throw new BadRequestException(
            tramite.estado_tramite !== 'FINALIZACION'
              ? 'Complete los pasos de la atención y confirme el pago antes de finalizar el trámite.'
              : 'Confirme el pago antes de finalizar el trámite.',
          );
        }
        entidad._user_update = idUsuario;
        entidad.usuario_actualizador = { id: idUsuario } as Usuario;
        tramite.estado_tramite = 'FINALIZADO';
        tramite.user_update = idUsuario;
        tramite.updated_at = new Date();
        await transmisionRepository.save(entidad);
        await tramiteRepository.save(tramite);
        return;
      }

      const pasoDestino = this.pasosAtencion.indexOf(estadoTramite);
      const pasoEstadoTramite = this.pasosAtencion.indexOf(
        tramite.estado_tramite,
      );
      const pasoGuardado = pasoEstadoTramite >= 0 ? pasoEstadoTramite : 0;
      if (pasoDestino < 0) {
        throw new BadRequestException(
          'El paso de atención tributaria no es válido.',
        );
      }
      if (Math.abs(pasoDestino - pasoGuardado) > 1) {
        throw new BadRequestException(
          'Navegue los pasos de la atención en orden, uno por uno.',
        );
      }

      if (
        tramite.estado_tramite === 'DOCUMENTOS' &&
        estadoTramite === 'PARTICIPANTES'
      ) {
        const requisitos = await manager
          .getRepository(RequisitoTransmision)
          .find({
            where: {
              transmision_id: entidad.id,
              estado: 'ACTIVO',
              deletedAt: IsNull(),
            },
          });
        if (requisitos.length === 0) {
          throw new BadRequestException(
            'El tipo de trámite tributario no tiene requisitos configurados. Configure al menos uno antes de continuar.',
          );
        }
        if (
          requisitos.some(
            (requisito) => requisito.estado_revision !== 'VERIFICADO',
          )
        ) {
          throw new BadRequestException(
            'Verifique todos los requisitos antes de avanzar al siguiente paso.',
          );
        }
      }

      entidad._user_update = idUsuario;
      entidad.usuario_actualizador = { id: idUsuario } as Usuario;
      tramite.estado_tramite = estadoTramite;
      tramite.user_update = idUsuario;
      tramite.updated_at = new Date();
      await transmisionRepository.save(entidad);
      await tramiteRepository.save(tramite);
    });
    if (estadoTramite === 'FINALIZADO') {
      try {
        const { rutaRelativa } =
          await this.formularioDeclaracionService.generarYGuardarPdfOficio(id);
        await this.transmisionRepository.update(id, {
          archivo_pdf: rutaRelativa,
        });
      } catch (error) {
        this.logger.warn(
          `No se pudo guardar el PDF del formulario para la transmisión ${id}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return this.buscarPorId(id);
  }

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<TransmisionMessageResponse> {
    const entidad = await this.transmisionRepository.findOne({ where: { id } });

    if (!entidad) {
      throw new NotFoundException('No se encontró la transmisión solicitada.');
    }

    await impedirEdicionSiPagado(
      this.transmisionRepository.manager,
      entidad.tramite_id,
    );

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

    await this.transmisionRepository.save(entidad);

    return {
      message: `Transmisión ${
        nuevoEstado === 'ACTIVO' ? 'activada' : 'inactivada'
      } correctamente.`,
    };
  }

  async verificarFormulario(
    idTransmision: string,
  ): Promise<VerificacionFormularioResponse> {
    // ✅ Validación defensiva
    if (
      !idTransmision ||
      idTransmision === 'undefined' ||
      idTransmision === 'null'
    ) {
      throw new BadRequestException(
        'El identificador de transmisión es inválido.',
      );
    }

    // 1) Buscar la transmisión activa con sus relaciones necesarias
    const transmision = await this.transmisionRepository.findOne({
      where: { id: idTransmision, estado: 'ACTIVO', deletedAt: IsNull() },
      relations: {
        inmueble: true,
        mueble: true,
        tramite: {
          personas: {
            persona_natural: true,
            persona_juridica: true,
          },
        },
      },
    });

    // 2) Si no existe la transmisión → 404
    if (!transmision) {
      throw new NotFoundException(
        'No existe su formulario de trámite para el identificador proporcionado.',
      );
    }

    // 3) Determinar si es inmueble o mueble
    const esInmueble = Boolean(transmision.inmueble_id);
    const esMueble = Boolean(transmision.mueble_id);

    if (!esInmueble && !esMueble) {
      throw new NotFoundException(
        'No existe su formulario de trámite: la transmisión no tiene un bien asociado.',
      );
    }

    // 4) Tipo de formulario y título según el bien
    let tipoFormulario: 'FORMULARIO 01' | 'FORMULARIO 02';
    let titulo: string;

    if (esInmueble) {
      tipoFormulario = 'FORMULARIO 01';
      titulo =
        'Impuesto departamental a las sucesiones hereditarias y transmisiones gratuitas de bienes (IDTGB) - Formulario 01: Cesión de bienes inmuebles';
    } else {
      tipoFormulario = 'FORMULARIO 02';
      titulo =
        'Impuesto departamental a las sucesiones hereditarias y transmisiones gratuitas de bienes (IDTGB) - Formulario 02: Cesión de bienes muebles, cuotas de capital y derechos';
    }

    // 5) Buscar el titular activo dentro de tramite.personas
    const titular = transmision.tramite?.personas?.find(
      (p) => p.titular && p.estado === 'ACTIVO' && !p.deleted_at,
    );

    // 6) Obtener beneficiario, CI y teléfono según persona natural o jurídica
    let beneficiario = '—';
    let ci = '—';
    let telefono = '—';

    if (titular?.persona_natural) {
      const pn = titular.persona_natural;

      beneficiario = [pn.nombres, pn.apellido_paterno, pn.apellido_materno]
        .filter(Boolean)
        .join(' ')
        .trim();

      ci = pn.numero_documento ?? '—';
      telefono = pn.telefono ?? '—';
    } else if (titular?.persona_juridica) {
      const pj = titular.persona_juridica;

      beneficiario = pj.razon_social ?? '—';
      ci = pj.nit ?? '—';
      telefono = pj.telefono ?? '—';
    }

    // 7) Formatear fecha de liquidación
    let fechaLiquidacion: string | null = null;

    if (transmision.fecha_liquidacion) {
      const iso = String(transmision.fecha_liquidacion).slice(0, 10);
      const [a, m, d] = iso.split('-');
      fechaLiquidacion = d && m && a ? `${d}/${m}/${a}` : iso;
    }

    // 8) Formatear fecha de hecho generador
    let fechaHechoGenerador: string | null = null;

    if (transmision.fecha_hecho_generador) {
      const iso = String(transmision.fecha_hecho_generador).slice(0, 10);
      const [a, m, d] = iso.split('-');
      fechaHechoGenerador = d && m && a ? `${d}/${m}/${a}` : iso;
    }

    // 9) Buscar pago asociado al trámite
    const pago = await this.pagoRepository.findOne({
      where: {
        tramite_id: transmision.tramite_id,
        estado: 'ACTIVO',
      },
    });

    // 10) Buscar actuantes (sujetos de transmisión)
    const actuantes = await this.sujetoTransmisionRepository.find({
      where: {
        transmision_id: transmision.id,
        estado: 'ACTIVO',
      },
      relations: {
        persona_natural: true,
        persona_juridica: true,
      },
    });

    // 11) Mapear actuantes a formato de respuesta
    const actuantesRespuesta = actuantes.map((actuante) => {
      let nombre = '—';
      let documento = '—';

      if (actuante.persona_natural) {
        const pn = actuante.persona_natural;
        nombre = [pn.nombres, pn.apellido_paterno, pn.apellido_materno]
          .filter(Boolean)
          .join(' ')
          .trim();
        documento = pn.numero_documento ?? '—';
      } else if (actuante.persona_juridica) {
        const pj = actuante.persona_juridica;
        nombre = pj.razon_social ?? '—';
        documento = pj.nit ?? '—';
      }

      return {
        rol: actuante.rol,
        nombre: nombre || '—',
        documento: documento || '—',
        participacion: actuante.participacion,
        parentesco: actuante.parentesco,
      };
    });

    // 12) Construir información del bien
    let bien: VerificacionFormularioResponse['bien'];

    if (esInmueble && transmision.inmueble) {
      const inm = transmision.inmueble;
      bien = {
        tipo: 'INMUEBLE',
        numeroInmueble: inm.numero_inmueble,
        codigoCatastral: inm.codigo_catastral,
        superficieTotal: inm.superficie_total,
        superficieTransferida: inm.superficie_transferida,
        folioReal: inm.folio_real,
        direccion: inm.direccion,
        localidad: inm.localidad,
        zona: inm.zona,
        ambito: inm.ambito,
        tipoInmueble: inm.tipo_inmueble,
        valorCatastral: inm.valor_catastral,
        gestionCatastro: inm.gestion_catastro,
      };
    } else if (esMueble && transmision.mueble) {
      const mue = transmision.mueble;
      bien = {
        tipo: 'MUEBLE',
        numeroMueble: mue.numero_mueble,
        tipoBien: mue.tipo_bien,
        descripcionMueble: mue.descripcion,
        matricula: mue.matricula,
        placa: mue.placa,
        marca: mue.marca,
        modelo: mue.modelo,
        anio: mue.anio,
        valorMueble: mue.valor,
      };
    } else {
      bien = { tipo: 'INMUEBLE' };
    }

    // 13) Construir información de pago
    let pagoRespuesta: VerificacionFormularioResponse['pago'] = null;

    if (pago) {
      pagoRespuesta = {
        monto: pago.monto,
        moneda: pago.moneda,
        fecha: pago.fecha,
        referenciaPago: pago.referencia_pago,
        nroComprobante: pago.nro_comprobante,
        nroTransaccion: pago.nro_transaccion,
        tipoPago: pago.tipo_pago,
        estadoPago: pago.estado_pago,
        fechaConfirmacion: pago.fecha_confirmacion
          ? new Date(pago.fecha_confirmacion).toLocaleString('es-BO')
          : null,
        nombrePagador: pago.nombre_pagador,
      };
    }

    // 14) Respuesta final
    return {
      mensaje: 'VERIFICADO',
      tipoFormulario,
      titulo,
      fechaLiquidacion,
      numeroTramite: transmision.tramite?.nro_tramite ?? '—',
      beneficiario: beneficiario || '—',
      ci: ci || '—',
      telefono: telefono || '—',
      numeroLiquidacion: transmision.nro_liquidacion ?? '—',
      // Información tributaria
      fechaHechoGenerador,
      baseImponibleDocumental: transmision.base_imponible_doc,
      baseImponibleDeclarada: transmision.base_imponible_dec,
      ufvActual: transmision.ufv_actual,
      ufvHechoGenerador: transmision.ufv_hecho_generador,
      superficieTransferencia: transmision.superficie_trans,
      estadoTransmision: transmision.estado_transmision,
      observaciones: transmision.observaciones,

      // Bien
      bien,

      // Pago
      pago: pagoRespuesta,

      // Actuantes
      actuantes: actuantesRespuesta,
    };
  }

  async generarFormularioVerificacion(
    idTransmision: string,
  ): Promise<{ html: string }> {
    if (
      !idTransmision ||
      idTransmision === 'undefined' ||
      idTransmision === 'null'
    ) {
      throw new BadRequestException(
        'El identificador de transmisión es inválido.',
      );
    }
    const transmision = await this.transmisionRepository.findOne({
      where: { id: idTransmision, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (!transmision) {
      throw new NotFoundException(
        'No existe su formulario de trámite para el identificador proporcionado.',
      );
    }
    const html = await this.formularioDeclaracionService.generarHtml(
      idTransmision,
      true,
    );
    return { html };
  }
}
