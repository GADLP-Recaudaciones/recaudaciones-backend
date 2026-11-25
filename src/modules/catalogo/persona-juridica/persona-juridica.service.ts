/**
 * Módulo: Catálogos - Personas Jurídicas
 * Archivo: persona-juridica.service.ts
 * Descripción:
 * Contiene la lógica de negocio para el registro, consulta,
 * actualización y administración de personas jurídicas.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */

import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  And,
  FindOptionsWhere,
  ILike,
  LessThanOrEqual,
  MoreThanOrEqual,
  Not,
  Repository,
} from 'typeorm';

import { PersonaJuridica } from './entities/persona-juridica.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { CreatePersonaJuridicaDto } from './dto/create-persona-juridica.dto';
import { UpdatePersonaJuridicaDto } from './dto/update-persona-juridica.dto';
import { QueryPersonaJuridicaDto } from './dto/query-persona-juridica.dto';
import { BuscarPersonaJuridicaDto } from './dto/buscar-persona-juridica.dto';

import {
  BuscarPersonaJuridicaResponse,
  PersonaJuridicaCreateResponse,
  PersonaJuridicaMessageResponse,
  PersonaJuridicaResponse,
} from './interface/persona-juridica-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { normalizarTextoMayusculas } from 'src/shared/util/normalizar-texto.util';
import { mapearRespuesta } from './util/map-response-personajuridica.util';

/**
 * Servicio encargado de gestionar las operaciones
 * del catálogo de personas jurídicas.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
@Injectable()
export class PersonaJuridicaService {
  /**
   * Logger del servicio para trazabilidad de operaciones.
   *
   * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
   */
  private readonly logger = new Logger(PersonaJuridicaService.name);

  /**
   * Inyecta el repositorio de personas jurídicas
   * para realizar las operaciones sobre la entidad.
   *
   * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
   */
  constructor(
    @InjectRepository(PersonaJuridica)
    private readonly personaJuridicaRepository: Repository<PersonaJuridica>,
  ) {}

  /*
  Nombre del método: crear
  Descripción: Registra una nueva persona jurídica, verificando que el NIT no
               se encuentre registrado previamente y asociando al usuario creador.
  Parámetros:
    - dto: CreatePersonaJuridicaDto (nit, razon_social, domicilio?, telefono?,
           email?)
    - idUsuario: string (usuario que crea)
  Respuestas posibles:
    - 201: Persona jurídica registrada exitosamente (con id).
    - 409: Ya existe una persona jurídica registrada con ese NIT.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async crear(
    dto: CreatePersonaJuridicaDto,
    idUsuario: string,
  ): Promise<PersonaJuridicaCreateResponse> {
    const datos = {
      ...dto,
      nit: normalizarTextoMayusculas(dto.nit)!,
      razon_social: normalizarTextoMayusculas(dto.razon_social)!,
      domicilio: normalizarTextoMayusculas(dto.domicilio),
      telefono: normalizarTextoMayusculas(dto.telefono),
      email: normalizarTextoMayusculas(dto.email),
    };
    const existente = await this.personaJuridicaRepository.findOne({
      where: { nit: datos.nit },
    });

    if (existente) {
      throw new ConflictException(
        'Ya existe una persona jurídica registrada con ese NIT.',
      );
    }

    const persona = this.personaJuridicaRepository.create({
      ...datos,
      estado: 'ACTIVO',
      createdAt: new Date(),
      updatedAt: new Date(),
      _user_created: idUsuario,
      _user_created_relacion: { id: idUsuario } as Usuario,
    });

    try {
      const guardada = await this.personaJuridicaRepository.save(persona);

      return {
        message: 'Persona jurídica registrada exitosamente.',
        id: guardada.id,
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe una persona jurídica registrada con ese NIT.',
        );
      }

      this.logger.error(
        `Error al crear persona jurídica. NIT: ${dto.nit}, Usuario: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  /*
  Nombre del método: listar
  Descripción: Obtiene el listado paginado de personas jurídicas aplicando
               búsqueda, filtros, fechas y ordenamiento.
  Parámetros:
    - query: QueryPersonaJuridicaDto (page, limit, search, status, startDate,
             endDate, sortBy, sortOrder)
  Respuestas posibles:
    - 200: Listado paginado de personas jurídicas.
    - 400: Rango de fechas inválido (startDate > endDate).
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async listar(
    query: QueryPersonaJuridicaDto,
  ): Promise<PaginatedResponse<PersonaJuridicaResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    } = query;

    // Validar rango de fechas
    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser mayor que la fecha final.',
      );
    }

    // Definir campos permitidos para ordenar
    const camposOrdenamiento: Record<string, keyof PersonaJuridica> = {
      createdAt: 'createdAt',
      nit: 'nit',
      razon_social: 'razon_social',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    // Construir filtros
    const filtros: FindOptionsWhere<PersonaJuridica> = {};

    // Filtro por estado
    if (status && status !== 'TODOS') {
      filtros.estado = status;
    } else if (!status) {
      filtros.estado = 'ACTIVO';
    }

    // Filtro por rango de fechas (horario local de Bolivia)
    if (startDate && endDate) {
      filtros.createdAt = And(
        MoreThanOrEqual(new Date(`${startDate}T00:00:00.000`)),
        LessThanOrEqual(new Date(`${endDate}T23:59:59.999`)),
      );
    } else if (startDate) {
      filtros.createdAt = MoreThanOrEqual(
        new Date(`${startDate}T00:00:00.000`),
      );
    } else if (endDate) {
      filtros.createdAt = LessThanOrEqual(new Date(`${endDate}T23:59:59.999`));
    }
    // Construir condiciones de búsqueda OR
    const condiciones: FindOptionsWhere<PersonaJuridica>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      condiciones.push(
        { ...filtros, nit: busqueda },
        { ...filtros, razon_social: busqueda },
        { ...filtros, email: busqueda },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [personas, total] =
        await this.personaJuridicaRepository.findAndCount({
          where: condiciones,
          relations: {
            _user_created_relacion: true,
            _user_update_relacion: true,
          },
          order: {
            [campoOrdenamiento]: sortOrder ?? 'DESC',
          },
          skip: (page - 1) * limit,
          take: limit,
        });

      const totalPages = Math.ceil(total / limit);

      return {
        items: personas.map((persona) => mapearRespuesta(persona)),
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
        `Error al listar personas jurídicas. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /*
  Nombre del método: buscarPorNit
  Descripción: Busca una persona jurídica mediante su NIT único. Devuelve el
               registro encontrado junto con la bandera "encontrada".
  Parámetros:
    - dto: BuscarPersonaJuridicaDto (nit)
  Respuestas posibles:
    - 200: Resultado con encontrada y persona (registro o null).
    - 404: No se encontró la persona jurídica solicitada.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
  Notas adicionales: Se usa para la ruta `persona-juridica/nit/:nit` y debe
                     declararse antes de `:id` para que la ruta literal no sea
                     capturada por el parámetro genérico.
*/
  async buscarPorNit(
    dto: BuscarPersonaJuridicaDto,
  ): Promise<BuscarPersonaJuridicaResponse> {
    const persona = await this.personaJuridicaRepository.findOne({
      where: { nit: normalizarTextoMayusculas(dto.nit)! },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
    });

    if (!persona) {
      throw new NotFoundException(
        'No se encontró la persona jurídica solicitada.',
      );
    }

    return {
      encontrada: persona !== null,
      persona: persona ? mapearRespuesta(persona) : null,
    };
  }

  /*
  Nombre del método: buscarPorId
  Descripción: Busca una persona jurídica mediante su identificador UUID.
               Si no existe, lanza excepción de recurso no encontrado.
  Parámetros:
    - id: string (identificador de la persona jurídica)
  Respuestas posibles:
    - 200: Registro encontrado.
    - 404: No se encontró la persona jurídica solicitada.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async buscarPorId(id: string): Promise<PersonaJuridicaResponse> {
    const persona = await this.personaJuridicaRepository.findOne({
      where: { id },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
      },
    });

    if (!persona) {
      throw new NotFoundException(
        'No se encontró la persona jurídica solicitada.',
      );
    }

    return mapearRespuesta(persona);
  }

  /*
  Nombre del método: actualizar
  Descripción: Actualiza la información de una persona jurídica existente.
               Verifica su estado ACTIVO y la unicidad del NIT cuando este cambia.
  Parámetros:
    - id: string (identificador de la persona jurídica)
    - dto: UpdatePersonaJuridicaDto (nit?, razon_social?, domicilio?,
           telefono?, email?)
    - idUsuario: string (usuario que actualiza)
  Respuestas posibles:
    - 200: Persona jurídica actualizada correctamente.
    - 400: No se puede actualizar una persona jurídica inactiva.
    - 404: No se encontró la persona jurídica solicitada.
    - 409: Ya existe otra persona jurídica registrada con ese NIT.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async actualizar(
    id: string,
    dto: UpdatePersonaJuridicaDto,
    idUsuario: string,
  ): Promise<PersonaJuridicaMessageResponse> {
    const datos = {
      ...dto,
      nit: normalizarTextoMayusculas(dto.nit),
      razon_social: normalizarTextoMayusculas(dto.razon_social),
      domicilio: normalizarTextoMayusculas(dto.domicilio),
      telefono: normalizarTextoMayusculas(dto.telefono),
      email: normalizarTextoMayusculas(dto.email),
    };
    const persona = await this.personaJuridicaRepository.findOne({
      where: { id: id },
    });

    if (!persona) {
      throw new NotFoundException(
        'No se encontró la persona jurídica solicitada.',
      );
    }

    if (persona.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar una persona jurídica inactiva.',
      );
    }

    if (datos.nit !== undefined && datos.nit !== persona.nit) {
      const existente = await this.personaJuridicaRepository.findOne({
        where: {
          nit: datos.nit,
          id: Not(id),
        },
      });

      if (existente) {
        throw new ConflictException(
          'Ya existe otra persona jurídica registrada con ese NIT.',
        );
      }
    }

    if (datos.nit !== undefined) persona.nit = datos.nit;
    if (datos.razon_social !== undefined) {
      persona.razon_social = datos.razon_social;
    }
    if (datos.domicilio !== undefined) persona.domicilio = datos.domicilio;
    if (datos.telefono !== undefined) persona.telefono = datos.telefono;
    if (datos.email !== undefined) persona.email = datos.email;

    persona.updatedAt = new Date();
    persona._user_update = idUsuario;
    persona._user_update_relacion = { id: idUsuario } as Usuario;

    try {
      await this.personaJuridicaRepository.save(persona);

      return {
        message: 'Persona jurídica actualizada correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'Ya existe otra persona jurídica registrada con ese NIT.',
        );
      }

      this.logger.error(
        `Error al actualizar persona jurídica. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  /*
  Nombre del método: cambiarEstado
  Descripción: Alterna el estado de una persona jurídica entre ACTIVO e INACTIVO.
               Actualiza datos de auditoría y registra o limpia la información
               de inactivación (eliminación lógica).
  Parámetros:
    - id: string (identificador de la persona jurídica)
    - idUsuario: string (usuario que realiza el cambio)
  Respuestas posibles:
    - 200: Registro de la Persona Jurídica activado/inactivado correctamente.
    - 404: No se encontró la persona jurídica solicitada.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<PersonaJuridicaMessageResponse> {
    const persona = await this.personaJuridicaRepository.findOne({
      where: { id: id },
    });

    if (!persona) {
      throw new NotFoundException(
        'No se encontró la persona jurídica solicitada.',
      );
    }

    const estadoAnterior = persona.estado;

    persona.estado = persona.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    persona.updatedAt = new Date();
    persona._user_update = idUsuario;
    persona._user_update_relacion = { id: idUsuario } as Usuario;

    if (persona.estado === 'INACTIVO') {
      persona.deletedAt = new Date();
      persona._user_delete = idUsuario;
      persona._user_delete_relacion = { id: idUsuario } as Usuario;
    } else {
      persona.deletedAt = null;
      persona._user_delete = null;
      persona._user_delete_relacion = null;
    }

    try {
      await this.personaJuridicaRepository.save(persona);

      return {
        message: `Registro de la Persona Juridica ${persona.estado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente.`,
      };
    } catch (error) {
      this.logger.error(
        `Error al cambiar estado de persona jurídica. ID: ${id}, Estado anterior: ${estadoAnterior}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }
}
