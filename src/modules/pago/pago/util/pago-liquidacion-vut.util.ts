import { ConflictException } from '@nestjs/common';
import { EntityManager, IsNull, LessThanOrEqual } from 'typeorm';
import { Liquidacion } from 'src/modules/tramite-vut/liquidacion/entities/liquidacion.entity';
import { IngresoTramite } from 'src/modules/tramite-vut/ingreso-tramite/entities/ingreso-tramite.entity';
import { Pago } from '../entities/pago.entity';
import { Transmision } from 'src/modules/tributaria/transmision/entities/transmision.entity';

export async function vincularPagoLiquidacionVut(
  manager: EntityManager, liquidacionId: string, pagoId: string, usuarioId: string,
) {
  const resultado = await manager.getRepository(Liquidacion).update(
    { id: liquidacionId, pago_id: IsNull(), estado: 'ACTIVO', deleted_at: IsNull(), estado_liquidacion: 'PENDIENTE' },
    { pago_id: pagoId, user_update: usuarioId, updated_at: new Date() },
  );
  if (!resultado.affected) throw new ConflictException('La liquidación ya tiene un pago vinculado.');
}

export async function marcarLiquidacionesPagadas(manager: EntityManager, pagoId: string, usuarioId: string) {
  const pago = await manager.getRepository(Pago).findOne({ where: { id: pagoId } });
  if (!pago || pago.estado_pago !== 'PAGADO') {
    throw new ConflictException('No se encontró el pago confirmado.');
  }

  // En Tributaria la entidad Transmision corresponde a tributaria.liquidacion.
  const tributarias = await manager.getRepository(Transmision).find({
    where: { tramite_id: pago.tramite_id, estado: 'ACTIVO', deletedAt: IsNull() },
  });
  if (tributarias.length > 1) {
    throw new ConflictException('El trámite tiene varias liquidaciones tributarias activas.');
  }
  if (tributarias.length === 1) {
    const liquidacion = tributarias[0];
    if (liquidacion.pago_id && liquidacion.pago_id !== pagoId) {
      throw new ConflictException('La liquidación tributaria ya tiene otro pago vinculado.');
    }
    const actualizada = await manager.getRepository(Transmision).update(
      { id: liquidacion.id, pago_id: liquidacion.pago_id ?? IsNull(), estado: 'ACTIVO', deletedAt: IsNull() },
      { pago_id: pagoId, _user_update: usuarioId, updatedAt: new Date() },
    );
    if (!actualizada.affected) {
      throw new ConflictException('La liquidación tributaria cambió durante la confirmación.');
    }
    return;
  }

  const resultado = await manager.getRepository(Liquidacion).update(
    { pago_id: pagoId, estado: 'ACTIVO', deleted_at: IsNull() },
    { estado_liquidacion: 'PAGADO', user_update: usuarioId, updated_at: new Date() },
  );
  if (resultado.affected) return;
  // Pagos anteriores a la vinculación explícita se resuelven por su ingreso y fecha.
  const ingreso = await manager.getRepository(IngresoTramite).findOne({
    where: { tramite_id: pago.tramite_id, estado: 'ACTIVO', deleted_at: IsNull(), created_at: LessThanOrEqual(pago.created_at) },
    order: { created_at: 'DESC' },
  });
  if (!ingreso) return;
  const liquidacion = await manager.getRepository(Liquidacion).findOne({
    where: { ingreso_tramite_id: ingreso.id, estado: 'ACTIVO', deleted_at: IsNull(), created_at: LessThanOrEqual(pago.created_at) },
    order: { created_at: 'DESC' },
  });
  if (!liquidacion) return;
  const vinculada = await manager.getRepository(Liquidacion).update(
    { id: liquidacion.id, pago_id: IsNull(), estado_liquidacion: 'PENDIENTE' },
    { pago_id: pagoId, estado_liquidacion: 'PAGADO', user_update: usuarioId, updated_at: new Date() },
  );
  if (!vinculada.affected && liquidacion.pago_id !== pagoId) {
    throw new ConflictException('La liquidación VUT ya está vinculada a otro pago.');
  }
}
