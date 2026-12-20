import { MigrationInterface, QueryRunner } from 'typeorm';

/** Relaciona cada inmueble con el municipio usado como base de su ubicación. */
export class MunicipioReferenciaInmueble1795500000013 implements MigrationInterface {
  name = 'MunicipioReferenciaInmueble1795500000013';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble
      ADD COLUMN IF NOT EXISTS municipio_id uuid NULL
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'fk_inmueble_municipio'
            AND conrelid = 'tributaria.inmueble'::regclass
        ) THEN
          ALTER TABLE tributaria.inmueble
          ADD CONSTRAINT fk_inmueble_municipio
          FOREIGN KEY (municipio_id) REFERENCES catalogo.municipio(id)
          ON DELETE RESTRICT;
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_inmueble_municipio_id
      ON tributaria.inmueble(municipio_id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS tributaria.idx_inmueble_municipio_id`);
    await queryRunner.query(`
      ALTER TABLE tributaria.inmueble
      DROP CONSTRAINT IF EXISTS fk_inmueble_municipio,
      DROP COLUMN IF EXISTS municipio_id
    `);
  }
}
