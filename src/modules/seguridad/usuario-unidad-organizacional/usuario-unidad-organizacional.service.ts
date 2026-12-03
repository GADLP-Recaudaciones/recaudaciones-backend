/**
 * Módulo: Seguridad / UsuarioUnidadOrganizacional
 * Archivo: usuario-unidad-organizacional.service.ts
 *
 * Administra las unidades organizacionales ADICIONALES de un usuario.
 *
 * Reglas:
 * - No modifica usuario.unidad_organizacional_id (unidad principal).
 * - No permite asignar como adicional la unidad principal.
 * - Reactiva asignaciones previas dadas de baja lógica.
 */

import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { UsuarioUnidadOrganizacional } from './entities/usuario-unidad-organizacional.entity';
import { Usuario } from '../usuario/entities/usuario.entity';
import { UnidadOrganizacional } from '../unidad-organizacional/entities/unidad-organizacional.entity';

import { AsignarVariasUnidadesDto } from './dto/asignar-varias-unidades.dto';
import { DesactivarVariasUnidadesDto } from './dto/desactivar-varias-unidades.dto';

import { mapearUnidadAdicional } from './util/map-response-usuario-unidad-organizacional.util';
import {
  UnidadUsuarioResponse,
  UsuarioUnidadOrganizacionalMessageResponse,
  UsuarioUnidadesResponse,
} from './interface/usuario-unidad-organizacional-response.interface';

import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { UnidadOrganizacionalResponse } from '../unidad-organizacional/interface/unidad-organizacional-response.interface';

@Injectable()
export class UsuarioUnidadOrganizacionalService {
  private readonly logger = new Logger(UsuarioUnidadOrganizacionalService.name);

  constructor(
    @InjectRepository(UsuarioUnidadOrganizacional)
    private readonly asignacionRepository: Repository<UsuarioUnidadOrganizacional>,
  ) {}

  /**
   * Devuelve la unidad principal del usuario junto con sus unidades
   * adicionales activas.
   */
  async listarPorUsuario(usuarioId: string): Promise<UnidadUsuarioResponse[]> {
    const usuario = await this.asignacionRepository.manager
      .getRepository(Usuario)
      .findOne({
        where: { id: usuarioId },
        relations: { unidad_organizacional: true },
      });

    if (!usuario) {
      throw new NotFoundException('No existe un usuario con ese identificador');
    }

    const adicionales = await this.asignacionRepository.find({
      where: {
        usuario_id: usuarioId,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
        unidad_organizacional: {
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
      },
      relations: { unidad_organizacional: true },
      order: { createdAt: 'ASC' },
    });

    return [
      ...(usuario.unidad_organizacional
        ? [
            {
              id: usuario.unidad_organizacional.id,
              codigo: usuario.unidad_organizacional.codigo,
              nombre: usuario.unidad_organizacional.nombre,
            },
          ]
        : []),
      ...adicionales.map(({ unidad_organizacional }) => ({
        id: unidad_organizacional.id,
        codigo: unidad_organizacional.codigo,
        nombre: unidad_organizacional.nombre,
      })),
    ];
  }

  /**
   * Asigna varias unidades adicionales a un usuario.
   * Reactiva asignaciones previamente dadas de baja.
   */
  async asignarVarias(
    usuarioId: string,
    dto: AsignarVariasUnidadesDto,
    idUsuario: string,
  ): Promise<UsuarioUnidadOrganizacionalMessageResponse> {
    return this.asignacionRepository.manager.transaction(async (manager) => {
      const usuarioRepo = manager.getRepository(Usuario);
      const unidadRepo = manager.getRepository(UnidadOrganizacional);
      const asignacionRepo = manager.getRepository(UsuarioUnidadOrganizacional);

      const usuario = await usuarioRepo.findOne({
        where: { id: usuarioId },
      });

      if (!usuario) {
        throw new NotFoundException(
          'No existe un usuario con ese identificador',
        );
      }

      if (usuario.estado !== 'ACTIVO' || usuario.deletedAt) {
        throw new ConflictException(
          'No se pueden asignar unidades a un usuario inactivo',
        );
      }

      // No permitir asignar como adicional la unidad principal.
      if (
        usuario.unidad_organizacional_id &&
        dto.unidades.includes(usuario.unidad_organizacional_id)
      ) {
        throw new ConflictException(
          'La unidad principal del usuario ya está asignada y no puede registrarse como adicional',
        );
      }

      const unidades = await unidadRepo.find({
        where: {
          id: In(dto.unidades),
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
      });

      if (unidades.length !== dto.unidades.length) {
        throw new NotFoundException(
          'Una o varias unidades no existen o no están disponibles',
        );
      }

      const existentes = await asignacionRepo.find({
        where: {
          usuario_id: usuarioId,
          unidad_organizacional_id: In(dto.unidades),
        },
      });

      const activas = existentes.filter(
        (asignacion) => asignacion.estado === 'ACTIVO' && !asignacion.deletedAt,
      );

      if (activas.length > 0) {
        throw new ConflictException(
          'Una o varias unidades ya están asignadas al usuario',
        );
      }

      const nuevas: UsuarioUnidadOrganizacional[] = [];

      for (const unidadId of dto.unidades) {
        const existente = existentes.find(
          (asignacion) => asignacion.unidad_organizacional_id === unidadId,
        );

        if (existente) {
          existente.estado = 'ACTIVO';
          existente.deletedAt = null;
          existente._user_delete = null;
          existente._user_update = idUsuario;
          nuevas.push(existente);
        } else {
          nuevas.push(
            asignacionRepo.create({
              usuario_id: usuarioId,
              unidad_organizacional_id: unidadId,
              estado: 'ACTIVO',
              usuario: { id: usuarioId },
              unidad_organizacional: { id: unidadId },
              usuario_creador: { id: idUsuario },
            }),
          );
        }
      }

      try {
        await asignacionRepo.save(nuevas);
      } catch (error) {
        if (esErrorDuplicado(error)) {
          throw new ConflictException(
            'Una o varias unidades ya están asignadas al usuario',
          );
        }
        this.logger.error(
          `Error al asignar unidades adicionales. Usuario: ${usuarioId}`,
          error instanceof Error ? error.stack : String(error),
        );
        throw new InternalServerErrorException(
          'No se pudieron asignar las unidades al usuario',
        );
      }

      return {
        message: 'Unidades asignadas al usuario correctamente',
      };
    });
  }

  /**
   * Desactiva (baja lógica) varias unidades adicionales del usuario.
   */
  async desactivarVarias(
    usuarioId: string,
    dto: DesactivarVariasUnidadesDto,
    idUsuario: string,
  ): Promise<UsuarioUnidadOrganizacionalMessageResponse> {
    return this.asignacionRepository.manager.transaction(async (manager) => {
      const usuarioRepo = manager.getRepository(Usuario);
      const asignacionRepo = manager.getRepository(UsuarioUnidadOrganizacional);

      const usuario = await usuarioRepo.findOne({
        where: { id: usuarioId },
      });

      if (!usuario) {
        throw new NotFoundException(
          'No existe un usuario con ese identificador',
        );
      }

      const asignaciones = await asignacionRepo.find({
        where: {
          usuario_id: usuarioId,
          unidad_organizacional_id: In(dto.unidades),
          estado: 'ACTIVO',
          deletedAt: IsNull(),
        },
      });

      if (asignaciones.length !== dto.unidades.length) {
        throw new ConflictException(
          'Una o varias asignaciones no existen o ya están inactivas',
        );
      }

      const fechaActual = new Date();

      for (const asignacion of asignaciones) {
        asignacion.estado = 'INACTIVO';
        asignacion.deletedAt = fechaActual;
        asignacion._user_delete = idUsuario;
        asignacion._user_update = null;
      }

      await asignacionRepo.save(asignaciones);

      return {
        message: 'Unidades desactivadas correctamente para el usuario',
      };
    });
  }
}
