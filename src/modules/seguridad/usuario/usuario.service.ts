/**
 * Módulo: Seguridad - Usuario
 * Archivo: usuario.service.ts
 * Descripción:
 * Contiene la lógica de negocio para la gestión de usuarios.
 * Permite registrar, consultar, actualizar y cambiar el estado
 * de los usuarios, incluyendo el control de auditoría.
 *
 * Desarrollado por: Missael Apaza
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

import { Usuario } from './entities/usuario.entity';
import { UsuarioUnidadOrganizacional } from '../usuario-unidad-organizacional/entities/usuario-unidad-organizacional.entity';

import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { QueryUsuarioDto } from './dto/query-usuario.dto';
import { ReasignarVentanillaDto } from './dto/reasignar-ventanilla.dto';

import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';

import { mapearRespuesta } from './util/map-response-usuario.util';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import {
  UsuarioMessageResponse,
  UsuarioResponse,
} from './interfaces/usuario-response.interface';
import { UnidadOrganizacionalService } from '../unidad-organizacional/unidad-organizacional.service';
import { SucursalService } from 'src/modules/catalogo/sucursal/sucursal.service';

@Injectable()
export class UsuarioService {
  private readonly logger = new Logger(UsuarioService.name);

    constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(UsuarioUnidadOrganizacional)
    private readonly usuarioUnidadRepository: Repository<UsuarioUnidadOrganizacional>,
    private readonly unidadOrganizacionalService: UnidadOrganizacionalService,
    private readonly sucursalService: SucursalService,
  ) {}

  /**
   * Registra un nuevo usuario.
   */
    async crear(
    dto: CreateUsuarioDto,
    idUsuario: string,
  ): Promise<UsuarioMessageResponse> {
    const existe = await this.usuarioRepository.findOne({
      where: [{ username: dto.username }, { email: dto.email }],
    });

    if (existe) {
      throw new ConflictException(
        'El nombre de usuario o correo electrónico ya se encuentra registrado',
      );
    }

    // Resolver la lista de unidades organizacionales.
    // La relación usuario <-> unidad organizacional es N:N pura:
    // todas las unidades se guardan en la tabla puente y no existe
    // unidad principal ni secundaria.
    const idsSolicitados = dto.unidad_organizacional_ids ?? [];

    if (idsSolicitados.length === 0) {
      throw new BadRequestException(
        'Debe seleccionar al menos una unidad organizacional.',
      );
    }

    // Validar que todas existan y estén activas.
    const unidades =
      await this.unidadOrganizacionalService.validarUnidadesActivas(
        idsSolicitados,
      );

    // Validar sucursal si vino.
    if (dto.sucursal_id) {
      await this.sucursalService.validarSucursal(dto.sucursal_id);
    }

    // Excluir del DTO los campos que no son columnas de la entidad.
    const {
      unidad_organizacional_ids: _unidadIdsIgnorados,
      ...datosUsuario
    } = dto;

    const usuario = this.usuarioRepository.create({
      ...datosUsuario,
      usuario_creador: { id: idUsuario },
    });

    try {
      await this.usuarioRepository.manager.transaction(async (manager) => {
        const usuarioRepo = manager.getRepository(Usuario);
        const puenteRepo = manager.getRepository(UsuarioUnidadOrganizacional);

        const guardado = await usuarioRepo.save(usuario);

        if (unidades.length > 0) {
          const asignaciones = unidades.map((unidad) =>
            puenteRepo.create({
              usuario_id: guardado.id,
              unidad_organizacional_id: unidad.id,
              estado: 'ACTIVO',
              usuario: { id: guardado.id },
              unidad_organizacional: { id: unidad.id },
              usuario_creador: { id: idUsuario },
            }),
          );
          await puenteRepo.save(asignaciones);
        }
      });

      return {
        message: 'Usuario registrado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El nombre de usuario o correo electrónico ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al crear usuario. Usuario creador: ${idUsuario}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException('No se pudo registrar el usuario');
    }
  }

  /**
   * Lista usuarios aplicando filtros y paginación.
   */

  async listar(
    query: QueryUsuarioDto,
  ): Promise<PaginatedResponse<UsuarioResponse>> {
    const {
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      status = 'ACTIVO',
      search,
      sucursal_id,
    } = query;

    // Validar paginación
    const pagina = Math.max(1, Number(page) || 1);
    const limite = Math.min(100, Math.max(1, Number(limit) || 10));

    // Campos permitidos para ordenar
    const camposOrdenamiento: Record<string, keyof Usuario> = {
      createdAt: 'createdAt',
      username: 'username',
      email: 'email',
      nombres: 'nombres',
      apellidoPaterno: 'apellidoPaterno',
      apellidoMaterno: 'apellidoMaterno',
    };

    const campoOrdenamiento = camposOrdenamiento[sortBy];

    if (!campoOrdenamiento) {
      throw new BadRequestException(
        'El campo de ordenamiento solicitado no es válido',
      );
    }

    const orden: 'ASC' | 'DESC' =
      String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Filtro por estado (sin excluir usuarios eliminados)
    const condicionesBase: FindOptionsWhere<Usuario> = {};

    if (status && status !== 'TODOS') {
      condicionesBase.estado = status;
    }

    // Filtro por sucursal.
    if (sucursal_id) {
      condicionesBase.sucursal_id = sucursal_id;
    }

    // Filtro por búsqueda
    let where: FindOptionsWhere<Usuario> | FindOptionsWhere<Usuario>[];

    if (search?.trim()) {
      const termino = `%${search.trim()}%`;

      where = [
        { ...condicionesBase, username: ILike(termino) },
        { ...condicionesBase, email: ILike(termino) },
        { ...condicionesBase, nombres: ILike(termino) },
        { ...condicionesBase, apellidoPaterno: ILike(termino) },
        { ...condicionesBase, apellidoMaterno: ILike(termino) },
        { ...condicionesBase, ci: ILike(termino) },
      ];
    } else {
      where = condicionesBase;
    }

    // Consulta
      const [registros, total] = await this.usuarioRepository.findAndCount({
      where,
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        sucursal: true,
      },
      order: {
        [campoOrdenamiento]: orden,
      },
      skip: (pagina - 1) * limite,
      take: limite,
    });

    // Mapear respuesta
    const items = registros.map((registro) => mapearRespuesta(registro));

    const totalPages = Math.ceil(total / limite);

    return {
      items,
      pagination: {
        total,
        page: pagina,
        limit: limite,
        totalPages,
        hasNextPage: pagina < totalPages,
        hasPreviousPage: pagina > 1,
      },
    };
  }

  /**
   * Busca un usuario mediante su identificador.
   */
  async buscarPorId(id: string): Promise<UsuarioResponse> {
    const usuario = await this.usuarioRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        sucursal: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException('No existe un usuario con ese identificador');
    }

    return mapearRespuesta(usuario);
  }

  /**
   * Busca un usuario mediante su username.
   */
  async buscarPorUsername(username: string): Promise<UsuarioResponse> {
    const usuario = await this.usuarioRepository.findOne({
      where: {
        username,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        sucursal: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException(
        'No existe un usuario activo con ese nombre de usuario',
      );
    }

    return mapearRespuesta(usuario);
  }

  /**
   * Lista los usuarios activos asignados a una sucursal.
   *
   * Operación de solo lectura, pensada para el detalle de sucursal:
   * muestra qué funcionarios operan en cada sede y en qué ventanilla.
   */
  async listarPorSucursal(sucursalId: string): Promise<UsuarioResponse[]> {
    const usuarios = await this.usuarioRepository.find({
      where: {
        sucursal_id: sucursalId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
        sucursal: true,
      },
      order: {
        apellidoPaterno: 'ASC',
        apellidoMaterno: 'ASC',
        nombres: 'ASC',
      },
    });

    return usuarios.map((usuario) => mapearRespuesta(usuario));
  }
  /**
   * Actualiza los datos de un usuario.
   */
  async actualizar(
    id: string,
    dto: UpdateUsuarioDto,
    idUsuario: string,
  ): Promise<UsuarioMessageResponse> {
    const usuario = await this.usuarioRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
    });

    if (!usuario) {
      throw new NotFoundException('No existe un usuario con ese identificador');
    }

    if (usuario.estado !== 'ACTIVO') {
      throw new ConflictException('No se puede actualizar un usuario inactivo');
    }

    if (dto.username && dto.username !== usuario.username) {
      const existeUsername = await this.usuarioRepository.findOne({
        where: { username: dto.username },
      });

      if (existeUsername) {
        throw new ConflictException(
          'El nombre de usuario ya se encuentra registrado',
        );
      }
    }

    if (dto.email && dto.email !== usuario.email) {
      const existeEmail = await this.usuarioRepository.findOne({
        where: { email: dto.email },
      });

      if (existeEmail) {
        throw new ConflictException(
          'El correo electrónico ya se encuentra registrado',
        );
      }
    }

    // Validar sucursal si vino.
    if (dto.sucursal_id !== undefined && dto.sucursal_id !== null) {
      await this.sucursalService.validarSucursal(dto.sucursal_id);
    }

    // Resolver la lista de unidades organizacionales, si vino en el DTO.
    // La relación es N:N pura: no existe unidad principal ni secundaria.
    const idsSolicitados = dto.unidad_organizacional_ids;

    let unidades: { id: string }[] | undefined = undefined;

    if (idsSolicitados !== undefined) {
      if (idsSolicitados.length === 0) {
        throw new BadRequestException(
          'Debe seleccionar al menos una unidad organizacional.',
        );
      }

      unidades =
        await this.unidadOrganizacionalService.validarUnidadesActivas(
          idsSolicitados,
        );
    }

    // Excluir del `assign` los campos que no son columnas directas.
    const {
      unidad_organizacional_ids: _unidadIdsIgnorados,
      ...datosUsuario
    } = dto;

    Object.assign(usuario, datosUsuario);

    usuario._user_update = idUsuario;

    try {
      await this.usuarioRepository.manager.transaction(async (manager) => {
        const usuarioRepo = manager.getRepository(Usuario);
        const puenteRepo = manager.getRepository(UsuarioUnidadOrganizacional);

        await usuarioRepo.save(usuario);

        // Sincronizar unidades solo si vino la lista.
        if (unidades !== undefined) {
          await this.sincronizarUnidades(
            puenteRepo,
            usuario.id,
            unidades.map((u) => u.id),
            idUsuario,
          );
        }
      });

      return {
        message: 'Usuario actualizado correctamente',
      };
    } catch (error: unknown) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException(
          'El nombre de usuario o correo electrónico ya se encuentra registrado',
        );
      }

      this.logger.error(
        `Error al actualizar usuario. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el usuario',
      );
    }
  }

  /**
   * Reasigna la sucursal y ventanilla de un usuario.
   *
   * Operación pensada para supervisores. Solo actualiza esos dos campos
   * y registra la auditoría de actualización. No toca unidades,
   * credenciales ni roles.
   */
  async reasignarVentanilla(
    id: string,
    dto: ReasignarVentanillaDto,
    idUsuario: string,
  ): Promise<UsuarioMessageResponse> {
    const usuario = await this.usuarioRepository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!usuario) {
      throw new NotFoundException('No existe un usuario con ese identificador');
    }

    if (usuario.estado !== 'ACTIVO') {
      throw new ConflictException(
        'No se puede reasignar la ventanilla de un usuario inactivo',
      );
    }

    await this.sucursalService.validarSucursal(dto.sucursal_id);

    usuario.sucursal_id = dto.sucursal_id;
    usuario.ventanilla = dto.ventanilla ?? null;
    usuario._user_update = idUsuario;
    usuario.updatedAt = new Date();

    try {
      await this.usuarioRepository.save(usuario);
      return { message: 'Ventanilla reasignada correctamente' };
    } catch (error: unknown) {
      this.logger.error(
        `Error al reasignar ventanilla. Usuario: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException(
        'No se pudo reasignar la ventanilla',
      );
    }
  }

  /**
   * Sincroniza las unidades organizacionales del usuario (N:N).
   *
   * - Reactiva asignaciones existentes que vuelven a estar en la lista.
   * - Desactiva (baja lógica) las asignaciones activas que ya no están.
   * - Inserta las nuevas.
   */
  private async sincronizarUnidades(
    puenteRepo: Repository<UsuarioUnidadOrganizacional>,
    usuarioId: string,
    idsDeseados: string[],
    idUsuario: string,
  ): Promise<void> {
    const existentes = await puenteRepo.find({
      where: { usuario_id: usuarioId },
    });

    const deseados = new Set(idsDeseados);
    const fechaActual = new Date();

    for (const asignacion of existentes) {
      const debeEstar = deseados.has(asignacion.unidad_organizacional_id);
      const estaActiva = asignacion.estado === 'ACTIVO' && !asignacion.deletedAt;

      if (debeEstar && !estaActiva) {
        // Reactivar.
        asignacion.estado = 'ACTIVO';
        asignacion.deletedAt = null;
        asignacion._user_delete = null;
        asignacion._user_update = idUsuario;
        await puenteRepo.save(asignacion);
      } else if (!debeEstar && estaActiva) {
        // Desactivar.
        asignacion.estado = 'INACTIVO';
        asignacion.deletedAt = fechaActual;
        asignacion._user_delete = idUsuario;
        asignacion._user_update = null;
        await puenteRepo.save(asignacion);
      }
      deseados.delete(asignacion.unidad_organizacional_id);
    }

    // Las que quedan en `deseados` son nuevas.
    if (deseados.size > 0) {
      const nuevas = [...deseados].map((unidadId) =>
        puenteRepo.create({
          usuario_id: usuarioId,
          unidad_organizacional_id: unidadId,
          estado: 'ACTIVO',
          usuario: { id: usuarioId },
          unidad_organizacional: { id: unidadId },
          usuario_creador: { id: idUsuario },
        }),
      );
      await puenteRepo.save(nuevas);
    }
  }

  /**
   * Cambia el estado de un usuario.
   */

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<UsuarioMessageResponse> {
    const usuario = await this.usuarioRepository.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!usuario) {
      throw new NotFoundException('No existe un usuario con ese identificador');
    }

    const nuevoEstado = usuario.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    usuario.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      usuario._user_delete = idUsuario;
      usuario.deletedAt = new Date();
      usuario._user_update = null;
    } else {
      usuario._user_delete = null;
      usuario.deletedAt = null;
      usuario._user_update = idUsuario;
    }

    try {
      await this.usuarioRepository.save(usuario);

      return {
        message: `Usuario ${
          nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'
        } correctamente`,
      };
    } catch (error: unknown) {
      this.logger.error(
        `Error al cambiar estado del usuario. ID: ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del usuario',
      );
    }
  }

  async validarUsuario(id: string): Promise<Usuario> {
    const usuario = await this.usuarioRepository.findOne({
      where: { id },
    });

    if (!usuario) {
      throw new NotFoundException('No existe un usuario con ese identificador');
    }

    if (usuario.estado !== 'ACTIVO' || usuario.deletedAt) {
      throw new ConflictException(
        'No se puede asignar un rol a un usuario inactivo',
      );
    }

    return usuario;
  }
}