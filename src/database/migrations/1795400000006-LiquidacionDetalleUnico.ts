import { MigrationInterface, QueryRunner } from 'typeorm';

/** Normaliza el nombre del detalle y consolida aranceles repetidos por liquidación. */
export class LiquidacionDetalleUnico1795400000006 implements MigrationInterface {
  name = 'LiquidacionDetalleUnico1795400000006';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tramite_vut.liquidacion_detalle') IS NULL
           AND to_regclass('tramite_vut.detalle_liquidacion') IS NOT NULL THEN
          ALTER TABLE tramite_vut.detalle_liquidacion RENAME TO liquidacion_detalle;
        ELSIF to_regclass('tramite_vut.liquidacion_detalle') IS NOT NULL
          AND to_regclass('tramite_vut.detalle_liquidacion') IS NOT NULL THEN
          ALTER TABLE tramite_vut.liquidacion_detalle
            DROP CONSTRAINT IF EXISTS uq_vut_liquidacion_detalle_arancel;
          EXECUTE 'INSERT INTO tramite_vut.liquidacion_detalle (
            id, liquidacion_id, arancel_detalle_id, cantidad, precio_unitario,
            sub_total, codigo_certificado, codigo_resolucion, rango_vendidos,
            observacion, estado, _created_at, _updated_at, _deleted_at,
            _user_created, _user_update, _user_delete
          ) SELECT
            id, liquidacion_id, arancel_detalle_id, cantidad, precio_unitario,
            sub_total, codigo_certificado, codigo_resolucion, rango_vendidos,
            observacion, estado, _created_at, _updated_at, _deleted_at,
            _user_created, _user_update, _user_delete
          FROM tramite_vut.detalle_liquidacion
          ON CONFLICT (id) DO NOTHING';
          DROP TABLE tramite_vut.detalle_liquidacion;
        END IF;
      END $$
    `);

    await queryRunner.query(`
      WITH duplicados AS (
        SELECT liquidacion_id, arancel_detalle_id,
          MIN(id::text)::uuid AS id_conservar,
          SUM(cantidad)::integer AS cantidad_total,
          SUM(sub_total) AS subtotal_total
        FROM tramite_vut.liquidacion_detalle
        GROUP BY liquidacion_id, arancel_detalle_id
        HAVING COUNT(*) > 1
      )
      UPDATE tramite_vut.liquidacion_detalle detalle
      SET cantidad = duplicados.cantidad_total,
          sub_total = duplicados.subtotal_total,
          precio_unitario = CASE
            WHEN duplicados.cantidad_total = 0 THEN detalle.precio_unitario
            ELSE ROUND(duplicados.subtotal_total / duplicados.cantidad_total, 2)
          END
      FROM duplicados
      WHERE detalle.id = duplicados.id_conservar
    `);

    await queryRunner.query(`
      WITH conservar AS (
        SELECT MIN(id::text)::uuid AS id_conservar, liquidacion_id, arancel_detalle_id
        FROM tramite_vut.liquidacion_detalle
        GROUP BY liquidacion_id, arancel_detalle_id
        HAVING COUNT(*) > 1
      )
      DELETE FROM tramite_vut.liquidacion_detalle detalle
      USING conservar
      WHERE detalle.liquidacion_id = conservar.liquidacion_id
        AND detalle.arancel_detalle_id = conservar.arancel_detalle_id
        AND detalle.id <> conservar.id_conservar
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'uq_vut_liquidacion_detalle_arancel'
        ) THEN
          ALTER TABLE tramite_vut.liquidacion_detalle
          ADD CONSTRAINT uq_vut_liquidacion_detalle_arancel
          UNIQUE (liquidacion_id, arancel_detalle_id);
        END IF;
      END $$
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE IF EXISTS tramite_vut.liquidacion_detalle
      DROP CONSTRAINT IF EXISTS uq_vut_liquidacion_detalle_arancel
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('tramite_vut.detalle_liquidacion') IS NULL
           AND to_regclass('tramite_vut.liquidacion_detalle') IS NOT NULL THEN
          ALTER TABLE tramite_vut.liquidacion_detalle RENAME TO detalle_liquidacion;
        END IF;
      END $$
    `);
  }
}
