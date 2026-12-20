import { impedirEdicionIngresoPagado } from 'src/modules/pago/pago/util/editar-tras-pago.util';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { RequisitoEntregado } from './entities/requisito-entregado.entity';
import { UpdateRequisitoEntregadoDto } from './dto/update-requisito-entregado.dto';

@Injectable()
export class RequisitoEntregadoService {
  constructor(
    @InjectRepository(RequisitoEntregado)
    private readonly repository: Repository<RequisitoEntregado>,
  ) {}

  async listarPorIngreso(ingresoId: string) {
    const registros = await this.repository.find({
      where: {
        ingreso_tramite_id: ingresoId,
        estado: 'ACTIVO',
        deleted_at: IsNull(),
      },
      relations: { arancel_requisito: { requisito: true }, adjuntos: true },
      order: { created_at: 'ASC' },
    });
    return registros.map((item) => ({
      id: item.id,
      ingreso_tramite_id: item.ingreso_tramite_id,
      arancel_requisito_id: item.arancel_requisito_id,
      codigo: item.arancel_requisito?.requisito?.codigo ?? '',
      nombre: item.arancel_requisito?.requisito?.nombre ?? '',
      descripcion: item.arancel_requisito?.requisito?.descripcion ?? '',
      orden: item.arancel_requisito?.orden ?? 0,
      estado_revision: item.estado_revision,
      observacion: item.observacion,
      adjuntos: (item.adjuntos ?? [])
        .filter((adjunto) => adjunto.estado === 'ACTIVO' && !adjunto.deleted_at)
        .map((adjunto) => ({
          id: adjunto.id,
          nombre_origen: adjunto.nombre_origen,
          nombre_archivo: adjunto.nombre_archivo,
          mime_type: adjunto.mime_type,
          extension: adjunto.extension,
          descripcion: adjunto.descripcion,
          created_at: adjunto.created_at,
        })),
    }));
  }

  async actualizar(
    id: string,
    dto: UpdateRequisitoEntregadoDto,
    userId: string,
  ) {
    const requisitoBloqueo = await this.repository.findOne({ where: { id } });
    if (requisitoBloqueo) await impedirEdicionIngresoPagado(this.repository.manager, requisitoBloqueo.ingreso_tramite_id);
    const registro = await this.repository.findOne({
      where: { id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!registro)
      throw new NotFoundException(
        'No se encontró el requisito del expediente.',
      );
    const observacionFinal =
      dto.observacion === undefined
        ? registro.observacion
        : dto.observacion?.trim() || null;
    if (dto.estado_revision === 'OBSERVADO' && !observacionFinal) {
      throw new BadRequestException(
        'Ingrese una observación antes de marcar el requisito como observado.',
      );
    }
    if (dto.estado_revision !== undefined)
      registro.estado_revision = dto.estado_revision;
    if (dto.observacion !== undefined) registro.observacion = observacionFinal;
    registro.user_update = userId;
    registro.updated_at = new Date();
    await this.repository.save(registro);
    return { message: 'Revisión del requisito actualizada correctamente.' };
  }
}
