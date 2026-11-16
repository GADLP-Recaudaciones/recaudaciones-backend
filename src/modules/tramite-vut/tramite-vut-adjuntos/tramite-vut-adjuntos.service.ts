import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, ILike, In, IsNull, Repository } from 'typeorm';

import { randomUUID } from 'crypto';
import { mkdir, writeFile, unlink, access } from 'fs/promises';
import { constants } from 'fs';
import { extname, isAbsolute, join, relative, resolve, sep } from 'path';

import { QueryTramiteAdjuntoDto } from './dto/query-tramite-adjunto.dto';

import {
  TramiteAdjuntoResponse,
  TramiteAdjuntoMessageResponse,
} from './interface/tramite-adjunto-response.interface';

import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { TramiteAdjunto } from './entities/tramite-vut-adjunto.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { CreateTramiteAdjuntoDto } from './dto/create-tramite-vut-adjunto.dto';
import { UpdateTramiteAdjuntoDto } from './dto/update-tramite-vut-adjunto.dto';
import { mapearRespuestaAdjunto } from './util/map-response-tramite-adjunto.util';
import {
  obtenerCarpetaAdjuntos,
  obtenerCarpetaBaseAdjuntos,
  obtenerRutaRelativaAdjunto,
} from './util/tramite-adjunto-path.util';
import { TramiteService } from 'src/modules/tramite/tramite/tramite.service';

@Injectable()
export class TramiteAdjuntoService {
  private readonly logger = new Logger(TramiteAdjuntoService.name);
  private readonly carpetaBase = obtenerCarpetaBaseAdjuntos();

  private readonly maximoArchivos = 10;
  private readonly tamanioMaximo = 10 * 1024 * 1024;

  constructor(
    @InjectRepository(TramiteAdjunto)
    private readonly adjuntoRepository: Repository<TramiteAdjunto>,

    private readonly tramiteService: TramiteService,
  ) {}

  // CREAR Y SUBIR ARCHIVOS

  async crear(
    dto: CreateTramiteAdjuntoDto,
    archivos: Express.Multer.File[],
    idUsuario: string,
  ): Promise<TramiteAdjuntoResponse[]> {
    // Validar que se hayan seleccionado archivos.
    if (!archivos || archivos.length === 0) {
      throw new BadRequestException('Debe seleccionar al menos un archivo.');
    }

    // Validar cantidad máxima de archivos.
    if (archivos.length > this.maximoArchivos) {
      throw new BadRequestException(
        `Solo se permiten ${this.maximoArchivos} archivos por solicitud.`,
      );
    }

    if (!dto.descripciones || dto.descripciones.length !== archivos.length) {
      throw new BadRequestException(
        'La cantidad de descripciones debe coincidir con la cantidad de archivos.',
      );
    }

    // Validar tamaño individual de cada archivo.
    for (const archivo of archivos) {
      if (archivo.size > this.tamanioMaximo) {
        throw new BadRequestException(
          `El archivo ${archivo.originalname} supera el tamaño máximo permitido de 10 MB.`,
        );
      }
    }

    // Obtener y validar el trámite activo.
    const tramite = await this.tramiteService.obtenerTramiteActivo(
      dto.tramite_id,
    );

    const nroTramite = tramite.nro_tramite;

    // Validar formato del número de trámite.
    if (!/^\d{4}-\d{6}$/.test(nroTramite)) {
      throw new BadRequestException(
        'El número de trámite no tiene un formato válido para almacenar archivos.',
      );
    }

    // Obtener carpeta de almacenamiento del trámite.
    const carpetaDestino = obtenerCarpetaAdjuntos(nroTramite);

    const rutasCreadas: string[] = [];

    try {
      // Crear carpeta si todavía no existe.
      await mkdir(carpetaDestino, { recursive: true });

      const adjuntos: TramiteAdjunto[] = [];

      // Procesar cada archivo con su descripción individual.
      for (let i = 0; i < archivos.length; i++) {
        const archivo = archivos[i];
        const descripcion = dto.descripciones[i];

        if (!archivo || !descripcion) {
          throw new BadRequestException(
            `No se encontró la descripción correspondiente al archivo ${i + 1}.`,
          );
        }

        // Obtener extensión original.
        const extension = extname(archivo.originalname)
          .toLowerCase()
          .slice(0, 15);

        // Generar nombre físico único.
        const nombreArchivo = `${randomUUID()}${extension}`;

        const rutaAbsoluta = join(carpetaDestino, nombreArchivo);

        // Conservar el nombre original enviado por el usuario.
        const nombreOrigen =
          archivo.originalname
            .replace(/\\/g, '/')
            .split('/')
            .pop()
            ?.slice(0, 255) ?? 'archivo';

        // Guardar archivo físicamente.
        await writeFile(rutaAbsoluta, archivo.buffer, {
          flag: 'wx',
        });

        rutasCreadas.push(rutaAbsoluta);

        // Obtener ruta relativa para la base de datos.
        const rutaRelativa = obtenerRutaRelativaAdjunto(
          nroTramite,
          nombreArchivo,
        );

        // Crear entidad con metadatos individuales.
        const adjunto = this.adjuntoRepository.create({
          tramite_id: tramite.id,
          tramite: { id: tramite.id } as Tramite,

          nombre_origen: nombreOrigen,
          nombre_archivo: nombreArchivo,
          ruta_archivo: rutaRelativa,

          mime_type: archivo.mimetype.slice(0, 150),
          extension,
          tamanio: String(archivo.size),

          descripcion,

          estado: 'ACTIVO',

          usuario_creador_id: idUsuario,
          usuario_creador: { id: idUsuario } as never,
        });

        adjuntos.push(adjunto);
      }

      // Guardar todos los registros en la base de datos.
      const guardados = await this.adjuntoRepository.save(adjuntos);

      // Recuperar registros con sus relaciones.
      const resultado = await this.adjuntoRepository.find({
        where: {
          id: In(guardados.map((adjunto) => adjunto.id)),
        },
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
      });

      // Retornar respuesta mapeada.
      return resultado.map(mapearRespuestaAdjunto);
    } catch (error) {
      // Eliminar archivos físicos si falla el registro.
      await Promise.all(
        rutasCreadas.map(async (ruta) => {
          try {
            await unlink(ruta);
          } catch {
            this.logger.warn(
              `No se pudo eliminar el archivo temporal: ${ruta}`,
            );
          }
        }),
      );

      // Conservar excepciones controladas.
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(
        `Error al registrar adjuntos del trámite ${nroTramite}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron registrar los archivos adjuntos.',
      );
    }
  }

  // LISTAR ADJUNTOS DE UN TRÁMITE

  async listar(
    idTramite: string,
    query: QueryTramiteAdjuntoDto,
  ): Promise<PaginatedResponse<TramiteAdjuntoResponse>> {
    try {
      const {
        page = 1,
        limit = 10,
        sortBy = 'createdAt',
        sortOrder = 'DESC',
        search,
        status = 'ACTIVO',
      } = query;

      const pagina = Math.max(1, Number(page) || 1);
      const limite = Math.min(100, Math.max(1, Number(limit) || 10));

      const skip = (pagina - 1) * limite;

      const columnasPermitidas: Record<string, keyof TramiteAdjunto> = {
        createdAt: 'createdAt',
        nombre_origen: 'nombre_origen',
        extension: 'extension',
        tamanio: 'tamanio',
      };

      const columnaOrden = columnasPermitidas[sortBy];

      if (!columnaOrden) {
        throw new BadRequestException(
          'El campo de ordenamiento solicitado no es válido',
        );
      }

      const filtros: FindOptionsWhere<TramiteAdjunto> = {
        tramite_id: idTramite,
      };

      if (status !== 'TODOS') {
        filtros.estado = status;
      }

      let where:
        FindOptionsWhere<TramiteAdjunto> | FindOptionsWhere<TramiteAdjunto>[] =
        filtros;

      if (search?.trim()) {
        const termino = `%${search.trim()}%`;

        where = [
          {
            ...filtros,
            nombre_origen: ILike(termino),
          },
          {
            ...filtros,
            extension: ILike(termino),
          },
          {
            ...filtros,
            descripcion: ILike(termino),
          },
        ];
      }

      const [registros, total] = await this.adjuntoRepository.findAndCount({
        where,
        relations: {
          usuario_creador: true,
          usuario_actualizador: true,
        },
        order: {
          [columnaOrden]: sortOrder,
        },
        skip,
        take: limite,
      });

      const totalPages = Math.ceil(total / limite);

      return {
        items: registros.map(mapearRespuestaAdjunto),
        pagination: {
          total,
          page: pagina,
          limit: limite,
          totalPages,
          hasNextPage: pagina < totalPages,
          hasPreviousPage: pagina > 1,
        },
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        'Error al listar archivos adjuntos',
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudieron obtener los archivos adjuntos',
      );
    }
  }

  // BUSCAR POR ID

  async buscarPorId(id: string): Promise<TramiteAdjuntoResponse> {
    const adjunto = await this.adjuntoRepository.findOne({
      where: {
        id,
      },
      relations: {
        usuario_creador: true,
        usuario_actualizador: true,
      },
    });

    if (!adjunto) {
      throw new NotFoundException('No se encontró el archivo adjunto');
    }

    return mapearRespuestaAdjunto(adjunto);
  }

  // OBTENER RUTA PARA DESCARGAR

  async obtenerRutaDescarga(
    id: string,
  ): Promise<{ ruta: string; nombre: string }> {
    const adjunto = await this.adjuntoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!adjunto) {
      throw new NotFoundException('No se encontró un archivo adjunto activo.');
    }

    // Resolver la ruta absoluta del archivo.
    const rutaAbsoluta = resolve(process.cwd(), adjunto.ruta_archivo);

    // Resolver la carpeta base permitida.
    const carpetaPermitida = resolve(this.carpetaBase);

    // Calcular la ruta relativa.
    const rutaRelativa = relative(carpetaPermitida, rutaAbsoluta);

    // Validar que el archivo esté dentro de la carpeta permitida.
    if (
      !rutaRelativa ||
      rutaRelativa === '..' ||
      rutaRelativa.startsWith(`..${sep}`) ||
      isAbsolute(rutaRelativa)
    ) {
      throw new BadRequestException('La ruta del archivo no es válida.');
    }

    // Verificar que el archivo exista y sea legible.
    try {
      await access(rutaAbsoluta, constants.R_OK);
    } catch {
      throw new NotFoundException(
        'El archivo físico no existe en el almacenamiento.',
      );
    }

    return {
      ruta: rutaAbsoluta,
      nombre: adjunto.nombre_origen,
    };
  }
  // ACTUALIZAR METADATOS

  async actualizar(
    id: string,
    dto: UpdateTramiteAdjuntoDto,
    idUsuario: string,
    archivo?: Express.Multer.File,
  ): Promise<TramiteAdjuntoMessageResponse> {
    const adjunto = await this.adjuntoRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
      },
    });

    if (!adjunto) {
      throw new NotFoundException('No se encontró un archivo adjunto activo.');
    }

    if (dto.descripcion === undefined && !archivo) {
      throw new BadRequestException(
        'Debe proporcionar una descripción o un archivo para actualizar.',
      );
    }

    if (archivo && archivo.size > this.tamanioMaximo) {
      throw new BadRequestException(
        'El archivo supera el tamaño máximo permitido.',
      );
    }

    try {
      if (dto.descripcion !== undefined) {
        adjunto.descripcion = dto.descripcion;
      }

      // Aquí posteriormente agregamos la lógica
      // para reemplazar el archivo físico si se proporciona.

      adjunto.usuario_actualizador_id = idUsuario;
      adjunto.updatedAt = new Date();

      await this.adjuntoRepository.save(adjunto);

      return {
        message: 'Archivo adjunto actualizado correctamente.',
      };
    } catch (error) {
      this.logger.error(
        `Error al actualizar adjunto ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo actualizar el archivo adjunto.',
      );
    }
  }

  // CAMBIAR ESTADO

  async cambiarEstado(
    id: string,
    idUsuario: string,
  ): Promise<TramiteAdjuntoMessageResponse> {
    const adjunto = await this.adjuntoRepository.findOne({
      where: {
        id,
      },
    });

    if (!adjunto) {
      throw new NotFoundException('No se encontró el archivo adjunto');
    }

    const nuevoEstado = adjunto.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';

    adjunto.estado = nuevoEstado;

    if (nuevoEstado === 'INACTIVO') {
      adjunto.usuario_eliminador_id = idUsuario;
      adjunto.deletedAt = new Date();

      adjunto.usuario_actualizador_id = null;
      adjunto.updatedAt = null;
    } else {
      adjunto.usuario_actualizador_id = idUsuario;
      adjunto.updatedAt = new Date();

      adjunto.usuario_eliminador_id = null;
      adjunto.deletedAt = null;
    }

    try {
      await this.adjuntoRepository.save(adjunto);

      return {
        message: `Archivo adjunto ${nuevoEstado === 'ACTIVO' ? 'activado' : 'inactivado'} correctamente`,
      };
    } catch (error) {
      this.logger.error(
        `Error al cambiar estado del adjunto ${id}`,
        error instanceof Error ? error.stack : String(error),
      );

      throw new InternalServerErrorException(
        'No se pudo cambiar el estado del archivo adjunto',
      );
    }
  }
}
