import { MigrationInterface, QueryRunner } from 'typeorm';

/** Agrega identificadores consultables para bienes inmuebles y muebles. */
export class NumeroBienesTributarios1795500000003
  implements MigrationInterface
{
  name = 'NumeroBienesTributarios1795500000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble
        ADD COLUMN IF NOT EXISTS numero_inmueble varchar(50)
    `);
    await queryRunner.query(`
      UPDATE tributaria.inmueble
         SET numero_inmueble = 'INM-' || replace(id::text, '-', '')
       WHERE numero_inmueble IS NULL OR btrim(numero_inmueble) = ''
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble
        ALTER COLUMN numero_inmueble SET NOT NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_tributaria_inmueble_numero
        ON tributaria.inmueble (numero_inmueble)
    `);

    await queryRunner.query(`
      ALTER TABLE tributaria.mueble
        ADD COLUMN IF NOT EXISTS numero_mueble varchar(50)
    `);
    await queryRunner.query(`
      UPDATE tributaria.mueble
         SET numero_mueble = 'MUE-' || replace(id::text, '-', '')
       WHERE numero_mueble IS NULL OR btrim(numero_mueble) = ''
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.mueble
        ALTER COLUMN numero_mueble SET NOT NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS uq_tributaria_mueble_numero
        ON tributaria.mueble (numero_mueble)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS tributaria.uq_tributaria_mueble_numero
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.mueble DROP COLUMN IF EXISTS numero_mueble
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS tributaria.uq_tributaria_inmueble_numero
    `);
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble DROP COLUMN IF EXISTS numero_inmueble
    `);
  }
}
