/**
 * Módulo: Catálogos - Cuentas Bancarias
 * Archivo: cuenta-bancaria.service.ts
 * Descripción:
 * Contiene la lógica de negocio para el registro, consulta,
 * actualización y administración de cuentas bancarias.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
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
import {
  And,
  DataSource,
  FindOptionsWhere,
  ILike,
  IsNull,
  LessThan,
  MoreThanOrEqual,
  Not,
  Repository,
} from 'typeorm';

import { CuentaBancaria } from './entities/cuenta-bancaria.entity';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';

import { CreateCuentaBancariaDto } from './dto/create-cuenta-bancaria.dto';
import { UpdateCuentaBancariaDto } from './dto/update-cuenta-bancaria.dto';
import { QueryCuentaBancariaDto } from './dto/query-cuenta-bancaria.dto';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import {
  CuentaBancariaMessageResponse,
  CuentaBancariaResponse,
} from './interfaces/cuenta-bancaria-response.interface';
import { mapearRespuesta } from './util/map-response-cuenta-bancaria.util';
import { BancoService } from '../banco/banco.service';
import { UnidadOrganizacionalService } from 'src/modules/seguridad/unidad-organizacional/unidad-organizacional.service';

/**
 * Servicio encargado de gestionar las operaciones
 * del catálogo de cuentas bancarias.
 *
 * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
 */
@Injectable()
export class CuentaBancariaService {
  /**
   * Logger del servicio para trazabilidad de operaciones.
   *
   * Desarrollado por: Missael Apaza - Fecha: 10/11/2026
   */
  private readonly logger = new Logger(CuentaBancariaService.name);

  /**
   * Inyecta los repositorios necesarios para gestionar
   * las cuentas bancarias y validar sus referencias.
   */
  constructor(
    @InjectRepository(CuentaBancaria)
    private readonly cuentaBancariaRepository: Repository<CuentaBancaria>,
    private readonly bancoService: BancoService,
    private readonly unidadOrganizacionalService: UnidadOrganizacionalService,
    private readonly dataSource: DataSource, // <-- Agregamos el DataSource para hacer consultas directas
  ) {}

  /*
  Nombre del método: crear
  Descripción: Registra una nueva cuenta bancaria, verificando sus referencias
               (banco y unidad organizacional opcional) y la unicidad por banco + número.
  Parámetros:
    - dto: CreateCuentaBancariaDto (banco_id, nro_cuenta, nombre_cuenta,
           unidad_organizacional_id?, tipo)
    - id_usuario: string (usuario que crea)
  Respuestas posibles:
    - 201: La cuenta bancaria fue registrada correctamente.
    - 400: Banco o unidad organizacional inválidos/inactivos.
    - 404: No se encontró el banco o la unidad organizacional.
    - 409: El número de cuenta ya se encuentra registrado para este banco.
    - 500: Ocurrió un error al registrar la cuenta bancaria.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/

  async crear(
    dto: CreateCuentaBancariaDto,
    id_usuario: string,
  ): Promise<CuentaBancariaMessageResponse> {
    // Valida que el banco exista delegando al BancoService.
    await this.bancoService.validarBanco(dto.banco_id);

    // Valida la unidad organizacional solo si fue enviada.
    if (dto.unidad_organizacional_id) {
      await this.unidadOrganizacionalService.validarUnidadOrganizacional(
        dto.unidad_organizacional_id,
      );
    }

    // Comprueba duplicidad de la cuenta por banco + número.
    const existente = await this.cuentaBancariaRepository.findOne({
      where: {
        banco_id: dto.banco_id,
        nro_cuenta: dto.nro_cuenta,
      },
    });

    if (existente) {
      throw new ConflictException(
        'El número de cuenta ya se encuentra registrado para este banco.',
      );
    }

    // Prepara la entidad asociando los datos del usuario creador.
    const cuenta = this.cuentaBancariaRepository.create({
      banco_id: dto.banco_id,
      nro_cuenta: dto.nro_cuenta,
      nombre_cuenta: dto.nombre_cuenta,
      unidad_organizacional_id: dto.unidad_organizacional_id ?? null,
      tipo: dto.tipo,
      estado: 'ACTIVO',
      createdAt: new Date(),
      _user_created: id_usuario,
      _user_created_relacion: { id: id_usuario } as Usuario,
    });

    try {
      await this.cuentaBancariaRepository.save(cuenta);

      return {
        message: 'La cuenta bancaria fue registrada correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El número de cuenta ya se encuentra registrado para este banco.',
        );
      }

      this.logger.error(
        `Error al registrar la cuenta bancaria. Banco: ${dto.banco_id}, Nro: ${dto.nro_cuenta}, Usuario: ${id_usuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al registrar la cuenta bancaria.',
      );
    }
  }

  /*
  Nombre del método: listar
  Descripción: Obtiene el listado paginado de cuentas bancarias aplicando
               búsqueda, filtros (estado, banco, unidad organizacional, tipo, fechas) y
               ordenamiento.
  Parámetros:
    - query: QueryCuentaBancariaDto (page, limit, search, status, startDate,
             endDate, sortBy, sortOrder, banco_id, unidad_organizacional_id, tipo)
  Respuestas posibles:
    - 200: Listado paginado de cuentas bancarias.
    - 400: Rango de fechas inválido (startDate > endDate).
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/

  async listar(
    query: QueryCuentaBancariaDto,
  ): Promise<PaginatedResponse<CuentaBancariaResponse>> {
    const {
      page = 1,
      limit = 10,
      search,
      status,
      startDate,
      endDate,
      sortBy,
      sortOrder,
      banco_id,
      unidad_organizacional_id,
      tipo,
    } = query;

    // Validar rango de fechas
    if (startDate && endDate && startDate > endDate) {
      throw new BadRequestException(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );
    }

    // Campos permitidos para ordenar
    const camposOrdenamiento: Record<string, keyof CuentaBancaria> = {
      nro_cuenta: 'nro_cuenta',
      nombre_cuenta: 'nombre_cuenta',
      tipo: 'tipo',
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy] ?? 'createdAt';

    // Construir filtros comunes
    const filtros: FindOptionsWhere<CuentaBancaria> = {};
    // Filtro por estado
    if (status && status !== 'TODOS') {
      filtros.estado = status;
    }
    // Si status es 'TODOS' o no viene, no aplicamos filtro de estado (trae todo)

    // Filtro por banco
    if (banco_id) {
      filtros.banco_id = banco_id;
    }

    // Filtro por unidad organizacional (automático si viene tramite_id)
    let unidadIdFinal = unidad_organizacional_id;
    
    if (query.tramite_id) {
      // Hacemos un query directo en lugar de JOIN para evitar problemas de esquemas
      const tramite = await this.dataSource.query(
        `SELECT t.id, tt.unidad_organizacional_id 
         FROM tramite.tramite t
         LEFT JOIN tramite.tipo_tramite tt ON t.tipo_tramite_id = tt.id
         WHERE t.id = $1`,
        [query.tramite_id]
      );
      
      if (tramite && tramite.length > 0) {
        unidadIdFinal = tramite[0].unidad_organizacional_id;
      }
    }
    if (unidadIdFinal) {
      filtros.unidad_organizacional_id = unidadIdFinal;
    }


    // Filtro por tipo
    if (tipo) {
      filtros.tipo = tipo;
    }

    // Filtro por rango de fechas (horario Bolivia)
    if (startDate && endDate) {
      filtros.createdAt = And(
        MoreThanOrEqual(new Date(`${startDate}T00:00:00.000`)),
        LessThan(new Date(`${endDate}T23:59:59.999`)),
      );
    } else if (startDate) {
      filtros.createdAt = MoreThanOrEqual(
        new Date(`${startDate}T00:00:00.000`),
      );
    } else if (endDate) {
      filtros.createdAt = LessThan(new Date(`${endDate}T23:59:59.999`));
    }

    // Construir condiciones OR para búsqueda general
    const condiciones: FindOptionsWhere<CuentaBancaria>[] = [];

    if (search?.trim()) {
      const busqueda = ILike(`%${search.trim()}%`);

      condiciones.push(
        { ...filtros, nro_cuenta: busqueda },
        { ...filtros, nombre_cuenta: busqueda },
        { ...filtros, tipo: busqueda },
        { ...filtros, unidad_organizacional: { nombre: busqueda } },
      );
    } else {
      condiciones.push(filtros);
    }

    try {
      const [registros, total] =
        await this.cuentaBancariaRepository.findAndCount({
          where: condiciones,
          relations: {
            _user_created_relacion: true,
            _user_update_relacion: true,
            banco: true,
            unidad_organizacional: true,
          },
          order: {
            [campoOrdenamiento]: sortOrder ?? 'DESC',
          },
          skip: (page - 1) * limit,
          take: limit,
        });

      const totalPages = Math.ceil(total / limit);

      return {
        items: registros.map((registro) => mapearRespuesta(registro)),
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
        `Error al listar cuentas bancarias. Página: ${page}, Límite: ${limit}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  /*
  Nombre del método: buscarPorId
  Descripción: Busca una cuenta bancaria mediante su identificador UUID.
               Si no existe, lanza excepción de recurso no encontrado.
  Parámetros:
    - id: string (identificador de la cuenta bancaria)
  Respuestas posibles:
    - 200: Registro encontrado.
    - 404: No se encontró la cuenta bancaria solicitada.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async buscarPorId(id: string): Promise<CuentaBancariaResponse> {
    const cuenta = await this.cuentaBancariaRepository.findOne({
      where: { id: id },
      relations: {
        _user_created_relacion: true,
        _user_update_relacion: true,
        unidad_organizacional: true,
      },
    });

    if (!cuenta) {
      throw new NotFoundException(
        'No se encontró la cuenta bancaria solicitada.',
      );
    }

    return mapearRespuesta(cuenta);
  }

  /*
  Nombre del método: actualizar
  Descripción: Actualiza la información de una cuenta bancaria. Verifica su
               estado ACTIVO, referencias (banco/unidad organizacional) y unicidad por
               banco + número cuando corresponda.
  Parámetros:
    - id: string (identificador de la cuenta bancaria)
    - dto: UpdateCuentaBancariaDto (banco_id?, nro_cuenta?, nombre_cuenta?,
           unidad_organizacional_id?, tipo?)
    - id_usuario: string (usuario que actualiza)
  Respuestas posibles:
    - 200: La cuenta bancaria fue actualizada correctamente.
    - 400: No se puede actualizar una cuenta bancaria inactiva / referencias inválidas.
    - 404: No se encontró la cuenta bancaria / banco / unidad organizacional.
    - 409: El número de cuenta ya se encuentra registrado para este banco.
    - 500: Ocurrió un error al actualizar la cuenta bancaria.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async actualizar(
    id: string,
    dto: UpdateCuentaBancariaDto,
    id_usuario: string,
  ): Promise<CuentaBancariaMessageResponse> {
    const cuenta = await this.cuentaBancariaRepository.findOne({
      where: { id: id },
    });

    if (!cuenta) {
      throw new NotFoundException(
        'No se encontró la cuenta bancaria solicitada.',
      );
    }

    if (cuenta.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'No se puede actualizar una cuenta bancaria inactiva.',
      );
    }

    const nuevoBanco = dto.banco_id ?? cuenta.banco_id;
    const nuevoNumero = dto.nro_cuenta ?? cuenta.nro_cuenta;

    if (dto.banco_id !== undefined) {
      await this.bancoService.validarBanco(dto.banco_id);
    }

    if (
      dto.unidad_organizacional_id !== undefined &&
      dto.unidad_organizacional_id !== null
    ) {
      await this.unidadOrganizacionalService.validarUnidadOrganizacional(
        dto.unidad_organizacional_id,
      );
    }

    // Solo valida unicidad si cambia banco o número.
    if (nuevoBanco !== cuenta.banco_id || nuevoNumero !== cuenta.nro_cuenta) {
      const existente = await this.cuentaBancariaRepository.findOne({
        where: {
          banco_id: nuevoBanco,
          nro_cuenta: nuevoNumero,
          id: Not(id),
        },
      });

      if (existente) {
        throw new ConflictException(
          'El número de cuenta ya se encuentra registrado para este banco.',
        );
      }
    }

    if (dto.banco_id !== undefined) {
      cuenta.banco_id = dto.banco_id;
    }

    if (dto.nro_cuenta !== undefined) {
      cuenta.nro_cuenta = dto.nro_cuenta;
    }

    if (dto.nombre_cuenta !== undefined) {
      cuenta.nombre_cuenta = dto.nombre_cuenta;
    }

    if (dto.unidad_organizacional_id !== undefined) {
      cuenta.unidad_organizacional_id = dto.unidad_organizacional_id;
    }

    if (dto.tipo !== undefined) {
      cuenta.tipo = dto.tipo;
    }

    cuenta.updatedAt = new Date();
    cuenta._user_update = id_usuario;
    cuenta._user_update_relacion = {
      id: id_usuario,
    } as Usuario;

    try {
      await this.cuentaBancariaRepository.save(cuenta);

      return {
        message: 'La cuenta bancaria fue actualizada correctamente.',
      };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El número de cuenta ya se encuentra registrado para este banco.',
        );
      }

      this.logger.error(
        `Error al actualizar la cuenta bancaria. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al actualizar la cuenta bancaria.',
      );
    }
  }
  /*
  Nombre del método: cambiarEstado
  Descripción: Alterna el estado de una cuenta bancaria entre ACTIVO e INACTIVO.
               Actualiza datos de auditoría y registra o limpia la información
               de inactivación (eliminación lógica).
  Parámetros:
    - id: string (identificador de la cuenta bancaria)
    - id_usuario: string (usuario que realiza el cambio)
  Respuestas posibles:
    - 200: Registro de la cuenta bancaria activado/inactivado correctamente.
    - 404: No se encontró la cuenta bancaria solicitada.
    - 500: Ocurrió un error al cambiar el estado de la cuenta bancaria.
  Fecha de creación: 2026-11-10
  Autor: Missael Apaza
*/
  async cambiarEstado(
    id: string,
    id_usuario: string,
  ): Promise<CuentaBancariaMessageResponse> {
    const cuenta = await this.cuentaBancariaRepository.findOne({
      where: { id: id },
    });

    if (!cuenta) {
      throw new NotFoundException(
        'No se encontró la cuenta bancaria solicitada.',
      );
    }

    const estadoAnterior = cuenta.estado;
    cuenta.estado = cuenta.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    cuenta.updatedAt = new Date();
    cuenta._user_update = id_usuario;
    cuenta._user_update_relacion = {
      id: id_usuario,
    } as Usuario;

    if (cuenta.estado === 'INACTIVO') {
      cuenta.deletedAt = new Date();
      cuenta._user_delete = id_usuario;
      cuenta._user_delete_relacion = {
        id: id_usuario,
      } as Usuario;
    } else {
      cuenta.deletedAt = null;
      cuenta._user_delete = null;
      cuenta._user_delete_relacion = null;
    }

    try {
      await this.cuentaBancariaRepository.save(cuenta);

      return {
        message: `Registro de la cuenta bancaria ${cuenta.estado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente.`,
      };
    } catch (error) {
      this.logger.error(
        `Error al cambiar el estado de la cuenta bancaria. ID: ${id}, Estado anterior: ${estadoAnterior}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'Ocurrió un error al cambiar el estado de la cuenta bancaria.',
      );
    }
  }

  // Funcion para validar si una cuenta vancair existe
  // Desarrollado por: Missael Apaza
  // Fecha: 11/11/2026
  async validarCuentaBancaria(id: string): Promise<void> {
    const cuenta = await this.cuentaBancariaRepository.findOne({
      where: { id: id },
    });

    if (!cuenta) {
      throw new NotFoundException(
        'No se encontró la cuenta bancaria solicitada.',
      );
    }

    if (cuenta.estado !== 'ACTIVO') {
      throw new BadRequestException(
        'La cuenta bancaria seleccionada se encuentra inactiva.',
      );
    }
  }
}
