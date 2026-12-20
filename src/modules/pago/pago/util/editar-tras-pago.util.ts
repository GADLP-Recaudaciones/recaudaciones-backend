import { ConflictException, NotFoundException } from '@nestjs/common';
import { EntityManager, IsNull, MoreThan, MoreThanOrEqual } from 'typeorm';
import { Pago } from '../entities/pago.entity';
import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';

export async function impedirEdicionSiPagado(manager: EntityManager, tramiteId: string) {
  const pago = await manager.getRepository(Pago).findOne({
    where: { tramite_id: tramiteId, estado: 'ACTIVO', estado_pago: 'PAGADO', deleted_at: IsNull() },
  });
  if (pago) throw new ConflictException('El trámite tiene un pago confirmado. Solo se permite finalizarlo.');
}

export async function impedirEdicionTransmisionPagada(manager: EntityManager, transmisionId: string) {
  const transmision = await manager.getRepository(Transmision).findOne({ where: { id: transmisionId } });
  if (!transmision) throw new NotFoundException('Transmisión no encontrada.');
  await impedirEdicionSiPagado(manager, transmision.tramite_id);
}

export async function impedirEdicionIngresoPagado(manager: EntityManager, ingresoId: string) {
  const ingreso = await manager.getRepository(IngresoTramite).findOne({ where: { id: ingresoId } });
  if (!ingreso) throw new NotFoundException('Ingreso VUT no encontrado.');
  const liquidacion = await manager.getRepository(Liquidacion).findOne({
    where: { ingreso_tramite_id: ingresoId, estado: 'ACTIVO', deleted_at: IsNull() },
    order: { created_at: 'DESC' },
  });
  if (liquidacion?.estado_liquidacion === 'PAGADO') {
    throw new ConflictException('La liquidación está pagada. Solo se permite finalizar el trámite.');
  }
  if (liquidacion?.pago_id) {
    const pago = await manager.getRepository(Pago).findOne({
      where: { id: liquidacion.pago_id, estado_pago: 'PAGADO', estado: 'ACTIVO', deleted_at: IsNull() },
    });
    if (pago) throw new ConflictException('El pago está confirmado. Solo se permite finalizar el trámite.');
  } else if (liquidacion) {
    const siguiente = await manager.getRepository(IngresoTramite).findOne({
      where: { tramite_id: ingreso.tramite_id, created_at: MoreThan(ingreso.created_at), estado: 'ACTIVO', deleted_at: IsNull() },
      order: { created_at: 'ASC' },
    });
    const pago = await manager.getRepository(Pago).findOne({
      where: { tramite_id: ingreso.tramite_id, created_at: MoreThanOrEqual(ingreso.created_at), estado_pago: 'PAGADO', estado: 'ACTIVO', deleted_at: IsNull() },
      order: { created_at: 'ASC' },
    });
    if (pago && (!siguiente || pago.created_at < siguiente.created_at)) {
      throw new ConflictException('El pago está confirmado. Solo se permite finalizar el trámite.');
    }
  }
}
