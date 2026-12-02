import { MigrationInterface, QueryRunner } from 'typeorm';

/** Retira la asociación directa pago-liquidación; pago conserva tramite_id. */
export class PagoVutSoloPorTramite1795500000008 implements MigrationInterface {
  name = 'PagoVutSoloPorTramite1795500000008';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE pago.pago
      DROP COLUMN IF EXISTS liquidacion_vut_id CASCADE
    `);
  }

  async down(_queryRunner: QueryRunner): Promise<void> {
    // No agregar la columna inversa: el modelo oficial no la contempla.
  }
}
