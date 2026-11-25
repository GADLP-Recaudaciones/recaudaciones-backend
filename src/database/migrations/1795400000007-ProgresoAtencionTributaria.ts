import { MigrationInterface, QueryRunner } from 'typeorm';

/** Persiste el último paso alcanzado por cada atención del wizard tributario. */
export class ProgresoAtencionTributaria1795400000007 implements MigrationInterface {
  name = 'ProgresoAtencionTributaria1795400000007';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.transmision
      ADD COLUMN IF NOT EXISTS paso_actual varchar(30) NOT NULL DEFAULT 'SOLICITUD'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE IF EXISTS tributaria.transmision
      DROP COLUMN IF EXISTS paso_actual
    `);
  }
}
