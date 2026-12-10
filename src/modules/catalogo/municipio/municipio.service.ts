import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, IsNull, Repository } from 'typeorm';
import { esErrorDuplicado } from 'src/shared/util/errores-duplicados.util';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { Usuario } from 'src/modules/seguridad/usuario/entities/usuario.entity';
import { CreateMunicipioDto } from './dto/create-municipio.dto';
import { QueryMunicipioDto } from './dto/query-municipio.dto';
import { UpdateMunicipioDto } from './dto/update-municipio.dto';
import { Municipio } from './entities/municipio.entity';
import { ProvinciaMunicipio } from './entities/provincia.entity';
import {
  MunicipioMessageResponse,
  MunicipioResponse,
  ProvinciaMunicipioOpcion,
} from './interface/municipio-response.interface';
import { mapearRespuesta } from './util/map-response-municipio.util';

@Injectable()
export class MunicipioService {
  private readonly logger = new Logger(MunicipioService.name);

  constructor(
    @InjectRepository(Municipio)
    private readonly municipioRepository: Repository<Municipio>,
    @InjectRepository(ProvinciaMunicipio)
    private readonly provinciaRepository: Repository<ProvinciaMunicipio>,
  ) {}

  async listar(
    query: QueryMunicipioDto,
  ): Promise<PaginatedResponse<MunicipioResponse>> {
    const { page = 1, limit = 10, search, status, provincia_id, sortBy, sortOrder } = query;
    const camposOrdenables: Record<string, string> = {
      createdAt: 'municipio.createdAt',
      nombre: 'municipio.nombre',
      codigo_municipio: 'municipio.codigo_municipio',
    };
    const orden = camposOrdenables[sortBy] ?? 'municipio.createdAt';

    const consulta = this.municipioRepository
      .createQueryBuilder('municipio')
      .leftJoinAndSelect('municipio.provincia', 'provincia')
      .leftJoinAndSelect('provincia.departamento', 'departamento')
      .leftJoinAndSelect('municipio.usuario_creador', 'creador')
      .leftJoinAndSelect('municipio.usuario_actualizador', 'actualizador')
      .leftJoinAndSelect('municipio.usuario_eliminador', 'eliminador');

    if (status && status !== 'TODOS') {
      consulta.andWhere('municipio.estado = :status', { status });
    } else if (!status) {
      consulta.andWhere('municipio.estado = :status', { status: 'ACTIVO' });
    }
    if (provincia_id) {
      consulta.andWhere('municipio.provincia_id = :provincia_id', { provincia_id });
    }
    if (search?.trim()) {
      const termino = `%${search.trim()}%`;
      consulta.andWhere(
        new Brackets((qb) => {
          qb.where('municipio.nombre ILIKE :termino', { termino })
            .orWhere('municipio.codigo_municipio ILIKE :termino', { termino })
            .orWhere('provincia.nombre ILIKE :termino', { termino })
            .orWhere('departamento.nombre ILIKE :termino', { termino });
        }),
      );
    }

    consulta
      // PostgreSQL conserva el formato decimal en JSONB; extraerlo como texto
      // evita que el parser JSON de Node elimine ceros finales.
      .addSelect("municipio.coordenadas ->> 'lat'", 'coordenadas_lat_texto')
      .addSelect("municipio.coordenadas ->> 'lng'", 'coordenadas_lng_texto');
    const total = await consulta.clone().getCount();
    const { entities: municipios, raw } = await consulta
      .orderBy(orden, sortOrder ?? 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getRawAndEntities();
    const totalPages = Math.ceil(total / limit);

    return {
      items: municipios.map((municipio, indice) =>
        mapearRespuesta(municipio, this.coordenadasDesdeTexto(raw[indice], municipio.coordenadas)),
      ),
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

  async listarProvinciasActivas(): Promise<ProvinciaMunicipioOpcion[]> {
    const provincias = await this.provinciaRepository.find({
      where: {
        estado: 'ACTIVO',
        deletedAt: IsNull(),
        departamento: { estado: 'ACTIVO', deletedAt: IsNull() },
      },
      relations: { departamento: true },
      order: { nombre: 'ASC' },
    });
    return provincias.map((provincia) => ({
      id: provincia.id,
      codigo_provincia: provincia.codigo_provincia,
      codigo_departamento: provincia.departamento?.codigo_departamento ?? '',
      nombre: provincia.nombre,
      departamento_id: provincia.departamento_id,
      departamento_nombre: provincia.departamento?.nombre ?? '',
    }));
  }

  async obtenerSiguienteCodigo(provinciaId: string): Promise<{ codigo_municipio: string }> {
    const provincia = await this.validarProvinciaActiva(provinciaId);
    const codigo_municipio = await this.generarCodigoMunicipio(provincia);
    return { codigo_municipio };
  }

  async buscarPorId(id: string): Promise<MunicipioResponse> {
    const { entities, raw } = await this.municipioRepository
      .createQueryBuilder('municipio')
      .leftJoinAndSelect('municipio.provincia', 'provincia')
      .leftJoinAndSelect('provincia.departamento', 'departamento')
      .leftJoinAndSelect('municipio.usuario_creador', 'creador')
      .leftJoinAndSelect('municipio.usuario_actualizador', 'actualizador')
      .leftJoinAndSelect('municipio.usuario_eliminador', 'eliminador')
      .addSelect("municipio.coordenadas ->> 'lat'", 'coordenadas_lat_texto')
      .addSelect("municipio.coordenadas ->> 'lng'", 'coordenadas_lng_texto')
      .where('municipio.id = :id', { id })
      .getRawAndEntities();
    const municipio = entities[0];
    if (!municipio) throw new NotFoundException('No existe el municipio solicitado.');
    return mapearRespuesta(municipio, this.coordenadasDesdeTexto(raw[0], municipio.coordenadas));
  }

  async crear(dto: CreateMunicipioDto, usuarioId: string): Promise<MunicipioMessageResponse> {
    const provincia = await this.validarProvinciaActiva(dto.provincia_id);
    const codigo_municipio = await this.generarCodigoMunicipio(provincia);
    if (await this.municipioRepository.exists({ where: { codigo_municipio } })) {
      throw new ConflictException('Ya existe un municipio con ese código.');
    }

    const municipio = this.municipioRepository.create({
      ...dto,
      codigo_municipio,
      estado: 'ACTIVO',
      createdAt: new Date(),
      deletedAt: null,
      _user_created: usuarioId,
      usuario_creador: { id: usuarioId } as Usuario,
      provincia: { id: dto.provincia_id } as ProvinciaMunicipio,
    });
    try {
      await this.municipioRepository.save(municipio);
      return { message: 'Municipio registrado correctamente.' };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe un municipio con ese código.');
      }
      this.logger.error('Error al registrar municipio.', error instanceof Error ? error.stack : String(error));
      throw error;
    }
  }

  async actualizar(
    id: string,
    dto: UpdateMunicipioDto,
    usuarioId: string,
  ): Promise<MunicipioMessageResponse> {
    const municipio = await this.municipioRepository.findOne({ where: { id } });
    if (!municipio) throw new NotFoundException('No existe el municipio solicitado.');
    if (municipio.estado !== 'ACTIVO') {
      throw new BadRequestException('No se puede editar un municipio inactivo.');
    }

    let codigo_municipio = municipio.codigo_municipio;
    if (dto.provincia_id && dto.provincia_id !== municipio.provincia_id) {
      const provincia = await this.validarProvinciaActiva(dto.provincia_id);
      codigo_municipio = await this.generarCodigoMunicipio(provincia);
    }
    if (codigo_municipio !== municipio.codigo_municipio) {
      const duplicado = await this.municipioRepository.exists({
        where: { codigo_municipio },
      });
      if (duplicado) throw new ConflictException('Ya existe un municipio con ese código.');
    }

    Object.assign(municipio, dto);
    municipio.codigo_municipio = codigo_municipio;
    if (dto.provincia_id) municipio.provincia = { id: dto.provincia_id } as ProvinciaMunicipio;
    municipio.updatedAt = new Date();
    municipio._user_update = usuarioId;
    municipio.usuario_actualizador = { id: usuarioId } as Usuario;
    municipio._user_delete = null;
    municipio.usuario_eliminador = null;
    try {
      await this.municipioRepository.save(municipio);
      return { message: 'Municipio actualizado correctamente.' };
    } catch (error) {
      if (esErrorDuplicado(error)) {
        throw new ConflictException('Ya existe un municipio con ese código.');
      }
      this.logger.error(`Error al actualizar el municipio ${id}.`, error instanceof Error ? error.stack : String(error));
      throw error;
    }
  }

  async cambiarEstado(id: string, usuarioId: string): Promise<MunicipioMessageResponse> {
    const municipio = await this.municipioRepository.findOne({ where: { id } });
    if (!municipio) throw new NotFoundException('No existe el municipio solicitado.');
    const activar = municipio.estado !== 'ACTIVO';
    municipio.estado = activar ? 'ACTIVO' : 'INACTIVO';
    municipio.updatedAt = new Date();
    municipio._user_update = activar ? usuarioId : null;
    municipio.usuario_actualizador = activar ? ({ id: usuarioId } as Usuario) : null;
    municipio.deletedAt = activar ? null : new Date();
    municipio._user_delete = activar ? null : usuarioId;
    municipio.usuario_eliminador = activar ? null : ({ id: usuarioId } as Usuario);
    await this.municipioRepository.save(municipio);
    return { message: `Municipio ${activar ? 'activado' : 'inactivado'} correctamente.` };
  }

  private async validarProvinciaActiva(id: string): Promise<ProvinciaMunicipio> {
    const provincia = await this.provinciaRepository.findOne({
      where: {
        id,
        estado: 'ACTIVO',
        deletedAt: IsNull(),
        departamento: { estado: 'ACTIVO', deletedAt: IsNull() },
      },
      relations: { departamento: true },
    });
    if (!provincia) throw new NotFoundException('La provincia seleccionada no está activa o no existe.');
    return provincia;
  }

  /**
   * Genera el código municipal con el formato:
   *   codigo_provincia (4 dígitos) + correlativo (2 dígitos)
   * El correlativo se calcula por provincia tomando el mayor código
   * existente que empiece con el código de la provincia y sumando 1.
   * El código es inmutable una vez creado.
   */
  private async generarCodigoMunicipio(
    provincia: ProvinciaMunicipio,
  ): Promise<string> {
    const codigoProvincia = (provincia.codigo_provincia ?? '').trim();
    if (!/^\d{4}$/.test(codigoProvincia)) {
      throw new BadRequestException(
        'No se pudo generar el código municipal: la provincia no tiene un código válido de 4 dígitos.',
      );
    }

    const ultimo = await this.municipioRepository
      .createQueryBuilder('municipio')
      .select('municipio.codigo_municipio', 'codigo')
      .where('municipio.provincia_id = :provinciaId', {
        provinciaId: provincia.id,
      })
      .andWhere('municipio.codigo_municipio LIKE :prefijo', {
        prefijo: `${codigoProvincia}%`,
      })
      .orderBy('municipio.codigo_municipio', 'DESC')
      .limit(1)
      .getRawOne<{ codigo: string }>();

    const correlativoActual = ultimo?.codigo
      ? Number(ultimo.codigo.slice(codigoProvincia.length))
      : 0;

    if (!Number.isFinite(correlativoActual)) {
      throw new BadRequestException(
        'No se pudo generar el código municipal: correlativo inválido.',
      );
    }

    const siguiente = correlativoActual + 1;
    if (siguiente > 99) {
      throw new BadRequestException(
        'No se pudo generar el código municipal: la provincia alcanzó el máximo de 99 municipios.',
      );
    }

    const codigo = `${codigoProvincia}${String(siguiente).padStart(2, '0')}`;
    if (!/^\d{6}$/.test(codigo)) {
      throw new BadRequestException(
        'No se pudo generar el código municipal con el formato esperado.',
      );
    }
    return codigo;
  }

  private coordenadasDesdeTexto(
    raw: Record<string, unknown>,
    respaldo: Municipio['coordenadas'],
  ): Municipio['coordenadas'] {
    const latitud = raw.coordenadas_lat_texto;
    const longitud = raw.coordenadas_lng_texto;
    if (typeof latitud === 'string' && typeof longitud === 'string') {
      return { lat: latitud, lng: longitud };
    }
    return respaldo;
  }
}