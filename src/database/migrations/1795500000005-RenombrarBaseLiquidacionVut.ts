import { MigrationInterface, QueryRunner } from 'typeorm';

/** Usa el nombre monto_base para la base registrada por cada concepto VUT. */
export class RenombrarBaseLiquidacionVut1795500000005
  implements MigrationInterface
{
  name = 'RenombrarBaseLiquidacionVut1795500000005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tramite_vut'
            AND table_name = 'liquidacion_detalle'
            AND column_name = 'monto_contrato'
        ) AND NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tramite_vut'
            AND table_name = 'liquidacion_detalle'
            AND column_name = 'monto_base'
        ) THEN
          ALTER TABLE tramite_vut.liquidacion_detalle
          RENAME COLUMN monto_contrato TO monto_base;
        ELSIF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tramite_vut'
            AND table_name = 'liquidacion_detalle'
            AND column_name = 'monto_base'
        ) THEN
          ALTER TABLE tramite_vut.liquidacion_detalle
          ADD COLUMN monto_base numeric(16, 2);
        END IF;
      END $$;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tramite_vut'
            AND table_name = 'liquidacion_detalle'
            AND column_name = 'monto_base'
        ) AND NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'tramite_vut'
            AND table_name = 'liquidacion_detalle'
            AND column_name = 'monto_contrato'
        ) THEN
          ALTER TABLE tramite_vut.liquidacion_detalle
          RENAME COLUMN monto_base TO monto_contrato;
        END IF;
      END $$;
    `);
  }
}
