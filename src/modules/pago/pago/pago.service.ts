import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Pago } from './entities/pago.entity';
import { Tramite } from 'src/modules/tramite/tramite/entities/tramite.entity';
import { CreatePagoDto } from './dto/create-pago.dto';
import { UpdatePagoDto } from './dto/update-pago.dto';
import { QueryPagoDto } from './dto/query-pago.dto';
import { PaginatedResponse } from 'src/shared/interface/paginated-response.interface';
import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';
import { CalculoTributario } from 'src/modules/tributaria/calculo-tributario/entities/calculo-tributario.entity';

@Injectable()
export class PagoService {
  constructor(
    @InjectRepository(Pago) private readonly repository: Repository<Pago>,
    @InjectRepository(Tramite)
    private readonly tramiteRepository: Repository<Tramite>,
    @InjectRepository(Transmision)
    private readonly transmisionRepository: Repository<Transmision>,
    @InjectRepository(CalculoTributario)
    private readonly calculoTributarioRepository: Repository<CalculoTributario>,
  ) {}

  async crear(dto: CreatePagoDto, usuarioId: string): Promise<Pago> {
    const tramite = await this.tramiteRepository.findOne({
      where: { id: dto.tramite_id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite) throw new NotFoundException('Trámite activo no encontrado.');

    const transmisionTributaria = await this.transmisionRepository.findOne({
      where: { tramite_id: tramite.id, estado: 'ACTIVO', deletedAt: IsNull() },
    });
    if (transmisionTributaria) {
      const calculo = await this.calculoTributarioRepository.findOne({
        where: {
          transmision_id: transmisionTributaria.id,
          estado: 'ACTIVO',
          vigente: true,
          deletedAt: IsNull(),
        },
        order: { fecha_calculo: 'DESC' },
      });
      if (!calculo) {
        throw new BadRequestException(
          'No se puede registrar el pago: la liquidación está pendiente de recargos o aún no fue calculada.',
        );
      }
      if (Number(dto.monto) > Number(calculo.total_pagar) + 0.001) {
        throw new BadRequestException(
          'El monto del pago no puede superar el total vigente de la liquidación.',
        );
      }
    }

    const pago = this.repository.create({
      ...dto,
      fecha: dto.fecha ?? new Date().toISOString().slice(0, 10),
      observacion: dto.observacion ?? null,
      nro_comprobante: dto.nro_comprobante ?? null,
      nro_transaccion: dto.nro_transaccion ?? null,
      estado: dto.estado ?? 'PENDIENTE',
      user_created: usuarioId,
    });
    const guardado = await this.repository.save(pago);
    tramite.estado_tramite = 'PAGO';
    tramite.user_update = usuarioId;
    tramite.updated_at = new Date();
    await this.tramiteRepository.save(tramite);
    return guardado;
  }

  async listar(query: QueryPagoDto): Promise<PaginatedResponse<Pago>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const builder = this.repository
      .createQueryBuilder('pago')
      .leftJoinAndSelect('pago.tramite', 'tramite')
      .leftJoinAndSelect('pago.cuenta_bancaria', 'cuenta_bancaria')
      .where('pago._deleted_at IS NULL');
    if (query.tramite_id)
      builder.andWhere('pago.tramite_id = :tramiteId', {
        tramiteId: query.tramite_id,
      });
    if (query.status && query.status !== 'TODOS')
      builder.andWhere('pago.estado = :estado', { estado: query.status });
    if (query.startDate)
      builder.andWhere('pago.fecha >= :desde', { desde: query.startDate });
    if (query.endDate)
      builder.andWhere('pago.fecha <= :hasta', { hasta: query.endDate });
    if (query.search?.trim()) {
      const term = `%${query.search.trim()}%`;
      builder.andWhere(
        '(pago.nro_comprobante ILIKE :term OR pago.nro_transaccion ILIKE :term OR tramite.nro_tramite ILIKE :term)',
        { term },
      );
    }
    const [items, total] = await builder
      .orderBy('pago.fecha', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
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

  async buscarPorId(id: string): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: { id },
      relations: { tramite: true, cuenta_bancaria: true },
    });
    if (!pago || pago.deleted_at)
      throw new NotFoundException('Pago no encontrado.');
    return pago;
  }

  async actualizar(
    id: string,
    dto: UpdatePagoDto,
    usuarioId: string,
  ): Promise<Pago> {
    const pago = await this.repository.findOne({ where: { id } });
    if (!pago) throw new NotFoundException('Pago no encontrado.');
    Object.assign(pago, dto, {
      user_update: usuarioId,
      updated_at: new Date(),
    });
    await this.repository.save(pago);
    return this.buscarPorId(id);
  }

  async simularConfirmacionBancoUnion(
    id: string,
    usuarioId: string,
  ): Promise<Pago> {
    const pago = await this.repository.findOne({
      where: { id, deleted_at: IsNull() },
    });
    if (!pago) throw new NotFoundException('Pago no encontrado.');
    if (pago.estado !== 'PENDIENTE') {
      throw new BadRequestException(
        'Solo se puede simular la confirmación de un pago pendiente.',
      );
    }
    const tramite = await this.tramiteRepository.findOne({
      where: { id: pago.tramite_id, estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (!tramite)
      throw new NotFoundException('Trámite asociado al pago no encontrado.');

    const fecha = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const identificador = pago.id.replace(/-/g, '').slice(0, 10).toUpperCase();
    const fechaCompacta = fecha.replace(/-/g, '');
    pago.estado = 'PAGADO';
    pago.fecha = fecha;
    pago.nro_comprobante = `DEMO-BU-${fechaCompacta}-${identificador}`;
    pago.nro_transaccion = `SIM-BU-${identificador}`;
    pago.observacion = [
      pago.observacion?.trim(),
      'Confirmación simulada de Banco Unión; no corresponde a una transacción bancaria real.',
    ]
      .filter(Boolean)
      .join(' ');
    pago.user_update = usuarioId;
    pago.updated_at = new Date();
    await this.repository.save(pago);
    tramite.estado_tramite = 'FINALIZACION';
    tramite.user_update = usuarioId;
    tramite.updated_at = new Date();
    await this.tramiteRepository.save(tramite);
    return this.buscarPorId(id);
  }

  async cambiarEstado(id: string, usuarioId: string): Promise<Pago> {
    const pago = await this.repository.findOne({ where: { id } });
    if (!pago) throw new NotFoundException('Pago no encontrado.');
    pago.estado = pago.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    pago.user_update = usuarioId;
    pago.updated_at = new Date();
    await this.repository.save(pago);
    return this.buscarPorId(id);
  }
}
