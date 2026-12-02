import { MigrationInterface, QueryRunner } from 'typeorm';

/** Guarda cero como base para los detalles VUT que no usan cálculo variable. */
export class ValorPredeterminadoMontoBaseVut1795500000006
  implements MigrationInterface
{
  name = 'ValorPredeterminadoMontoBaseVut1795500000006';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE tramite_vut.liquidacion_detalle
      SET monto_base = 0
      WHERE monto_base IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE tramite_vut.liquidacion_detalle
      ALTER COLUMN monto_base SET DEFAULT 0,
      ALTER COLUMN monto_base SET NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tramite_vut.liquidacion_detalle
      ALTER COLUMN monto_base DROP NOT NULL,
      ALTER COLUMN monto_base DROP DEFAULT
    `);
  }
}
