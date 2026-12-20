import { MigrationInterface, QueryRunner } from 'typeorm';

/** La bitácora es transversal al sistema y ya no clasifica eventos por sistema. */
export class EliminarSistemaIdBitacora1795500000010 implements MigrationInterface {
  name = 'EliminarSistemaIdBitacora1795500000010';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.bitacora_general
      DROP COLUMN IF EXISTS sistema_id
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.bitacora_general
      ADD COLUMN IF NOT EXISTS sistema_id uuid
    `);
  }
}
