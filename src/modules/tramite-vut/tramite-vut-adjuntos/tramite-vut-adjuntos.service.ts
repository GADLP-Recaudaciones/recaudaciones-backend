import { impedirEdicionIngresoPagado } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { access, mkdir, unlink, writeFile } from 'fs/promises';
import { constants } from 'fs';
import { extname, isAbsolute, join, relative, resolve, sep } from 'path';
import { IsNull, Repository } from 'typeorm';
import { TramiteAdjunto } from './entities/tramite-vut-adjunto.entity';
import { RequisitoEntregado } from '../requisito-entregado/entities/requisito-entregado.entity';
import { CreateTramiteAdjuntoDto } from './dto/create-tramite-vut-adjunto.dto';
import { UpdateTramiteAdjuntoDto } from './dto/update-tramite-vut-adjunto.dto';
import {
  obtenerCarpetaAdjuntos,
  obtenerCarpetaBaseAdjuntos,
  obtenerRutaRelativaAdjunto,
} from './util/tramite-adjunto-path.util';

@Injectable()
export class TramiteAdjuntoService {
  private readonly carpetaBase = obtenerCarpetaBaseAdjuntos();
  private readonly limiteBytes = 10 * 1024 * 1024;

  constructor(
    @InjectRepository(TramiteAdjunto)
    private readonly repository: Repository<TramiteAdjunto>,
    @InjectRepository(RequisitoEntregado)
    private readonly requisitoRepository: Repository<RequisitoEntregado>,
  ) {}

  async crear(
    dto: CreateTramiteAdjuntoDto,
    archivo: Express.Multer.File,
    userId: string,
  ) {
    if (!archivo)
      throw new BadRequestException('Seleccione un archivo para adjuntar.');
    if (archivo.size > this.limiteBytes)
      throw new BadRequestException(
        'El archivo supera el tamaño máximo permitido de 10 MB.',
      );
    const requisito = await this.requisitoRepository.findOne({
      where: {
        id: dto.requisito_entregado_id,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { ingreso_tramite: { tramite: true } },
    });
    if (!requisito)
      throw new NotFoundException(
        'No se encontró el requisito activo del expediente.',
      );

    await impedirEdicionIngresoPagado(
      this.repository.manager,
      requisito.ingreso_tramite_id,
    );

    const nroTramite = requisito.ingreso_tramite.tramite.nro_tramite;
    const carpeta = obtenerCarpetaAdjuntos(nroTramite);
    await mkdir(carpeta, { recursive: true });
    const extension = extname(archivo.originalname).toLowerCase().slice(0, 15);
    const nombreArchivo = `${randomUUID()}${extension}`;
    const rutaAbsoluta = join(carpeta, nombreArchivo);
    const nombreOrigen =
      archivo.originalname
        .replace(/\\/g, '/')
        .split('/')
        .pop()
        ?.slice(0, 255) ?? 'archivo';
    await writeFile(rutaAbsoluta, archivo.buffer, { flag: 'wx' });

    try {
      const adjunto = this.repository.create({
        requisito_entregado_id: requisito.id,
        requisito_entregado: requisito,
        nombre_origen: nombreOrigen,
        nombre_archivo: nombreArchivo,
        ruta: obtenerRutaRelativaAdjunto(nroTramite, nombreArchivo),
        mime_type: archivo.mimetype.slice(0, 150),
        extension,
        descripcion: dto.descripcion?.trim() || null,
        estado: 'ACTIVO',
        user_created: userId,
      });
      const guardado = await this.repository.save(adjunto);
      return this.respuesta(guardado);
    } catch (error) {
      await unlink(rutaAbsoluta).catch(() => undefined);
      throw error;
    }
  }

  async listarPorRequisito(requisitoId: string) {
    const registros = await this.repository.find({
      where: {
        requisito_entregado_id: requisitoId,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      order: { created_at: 'ASC' },
    });
    return registros.map((registro) => this.respuesta(registro));
  }

  async buscarPorId(id: string) {
    const adjunto = await this.repository.findOne({
      where: { id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!adjunto)
      throw new NotFoundException('No se encontró el archivo adjunto.');
    return this.respuesta(adjunto);
  }

  async obtenerRutaDescarga(
    id: string,
  ): Promise<{ ruta: string; nombre: string }> {
    const adjunto = await this.repository.findOne({
      where: { id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!adjunto)
      throw new NotFoundException('No se encontró un archivo activo.');
    const rutaAbsoluta = resolve(process.cwd(), adjunto.ruta);
    const rutaRelativa = relative(resolve(this.carpetaBase), rutaAbsoluta);
    if (
      !rutaRelativa ||
      rutaRelativa === '..' ||
      rutaRelativa.startsWith(`..${sep}`) ||
      isAbsolute(rutaRelativa)
    ) {
      throw new BadRequestException('La ruta del archivo no es válida.');
    }
    await access(rutaAbsoluta, constants.R_OK).catch(() => {
      throw new NotFoundException('El archivo físico no está disponible.');
    });
    return { ruta: rutaAbsoluta, nombre: adjunto.nombre_origen };
  }

  async actualizar(id: string, dto: UpdateTramiteAdjuntoDto, userId: string) {
    const adjunto = await this.repository.findOne({
      where: { id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!adjunto)
      throw new NotFoundException('No se encontró un archivo activo.');
    const requisito = await this.requisitoRepository.findOne({
      where: { id: adjunto.requisito_entregado_id },
    });
    if (requisito)
      await impedirEdicionIngresoPagado(
        this.repository.manager,
        requisito.ingreso_tramite_id,
      );
    if (dto.descripcion === undefined)
      throw new BadRequestException(
        'No se indicó ningún dato para actualizar.',
      );
    adjunto.descripcion = dto.descripcion.trim() || null;
    adjunto.user_update = userId;
    adjunto.updated_at = new Date();
    await this.repository.save(adjunto);
    return { message: 'Descripción del adjunto actualizada correctamente.' };
  }

  async cambiarEstado(id: string, userId: string) {
    const adjunto = await this.repository.findOne({ where: { id } });

    if (!adjunto)
      throw new NotFoundException('No se encontró el archivo adjunto.');

    const requisito = await this.requisitoRepository.findOne({
      where: { id: adjunto.requisito_entregado_id },
    });
    if (requisito)
      await impedirEdicionIngresoPagado(
        this.repository.manager,
        requisito.ingreso_tramite_id,
      );

    adjunto.estado = adjunto.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    let rutaAbsoluta: string | null = null;
    try {
      const candidata = resolve(process.cwd(), adjunto.ruta);
      const rutaRelativa = relative(resolve(this.carpetaBase), candidata);
      if (
        rutaRelativa &&
        rutaRelativa !== '..' &&
        !rutaRelativa.startsWith(`..${sep}`) &&
        !isAbsolute(rutaRelativa)
      ) {
        rutaAbsoluta = candidata;
      }
    } catch {
      rutaAbsoluta = null;
    }

    await this.repository.delete({ id: adjunto.id });

    if (rutaAbsoluta) {
      try {
        await unlink(rutaAbsoluta);
      } catch {
        // Si el archivo físico ya no existe, no se interrumpe la eliminación.
      }
    }

    return {
      message: 'Adjunto eliminado correctamente.',
    };
  }

  private respuesta(adjunto: TramiteAdjunto) {
    return {
      id: adjunto.id,
      requisito_entregado_id: adjunto.requisito_entregado_id,
      nombre_origen: adjunto.nombre_origen,
      nombre_archivo: adjunto.nombre_archivo,
      mime_type: adjunto.mime_type,
      extension: adjunto.extension,
      descripcion: adjunto.descripcion,
      estado: adjunto.estado,
      created_at: adjunto.created_at,
    };
  }
}
