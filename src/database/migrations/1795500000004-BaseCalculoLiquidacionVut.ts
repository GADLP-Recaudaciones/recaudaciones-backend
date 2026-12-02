import { MigrationInterface, QueryRunner } from 'typeorm';

/** Conserva la base ingresada para los aranceles calculados en liquidaciones VUT. */
export class BaseCalculoLiquidacionVut1795500000004
  implements MigrationInterface
{
  name = 'BaseCalculoLiquidacionVut1795500000004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tramite_vut.liquidacion_detalle
      ADD COLUMN IF NOT EXISTS monto_contrato numeric(16, 2)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tramite_vut.liquidacion_detalle
      DROP COLUMN IF EXISTS monto_contrato
    `);
  }
}

