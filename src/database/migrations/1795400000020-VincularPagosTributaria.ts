import { MigrationInterface, QueryRunner } from 'typeorm';

/** Repara vínculos históricos inequívocos sin sobrescribir pagos existentes. */
export class VincularPagosTributaria1795400000020 implements MigrationInterface {
  name = 'VincularPagosTributaria1795400000020';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      WITH candidatos AS (
        SELECT l.id AS liquidacion_id, p.id AS pago_id,
               count(*) OVER (PARTITION BY l.id) AS pagos,
               count(*) OVER (PARTITION BY p.id) AS liquidaciones
        FROM tributaria.liquidacion l
        JOIN pago.pago p ON p.tramite_id = l.tramite_id
        WHERE l.pago_id IS NULL AND l.estado = 'ACTIVO' AND l._deleted_at IS NULL
          AND p.estado_pago = 'PAGADO' AND p.estado = 'ACTIVO' AND p._deleted_at IS NULL
          AND NOT EXISTS (
            SELECT 1 FROM tributaria.liquidacion otra
            WHERE otra.tramite_id = l.tramite_id
              AND otra.id <> l.id AND otra.estado = 'ACTIVO' AND otra._deleted_at IS NULL
          )
      )
      UPDATE tributaria.liquidacion l
      SET pago_id = c.pago_id, _updated_at = now()
      FROM candidatos c
      WHERE l.id = c.liquidacion_id AND l.pago_id IS NULL
        AND c.pagos = 1 AND c.liquidaciones = 1
    `);
  }

  async down(): Promise<void> {
    // No se eliminan vínculos de pagos confirmados al revertir la migración.
  }
}
